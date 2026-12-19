// Watches what's playing on Spotify / YouTube Music / Apple Music web players
// and asks the background worker whether vinyl.ae has it on vinyl.
(() => {
  const POLL_MS = 4000;
  let lastKey = "";

  const txt = (sel) => document.querySelector(sel)?.textContent?.trim() || "";

  function fromMediaSession() {
    try {
      const m = navigator.mediaSession && navigator.mediaSession.metadata;
      if (m && m.artist) return { title: m.title || "", artist: m.artist || "", album: m.album || "" };
    } catch (_) { /* not exposed in this world */ }
    return null;
  }

  function fromDom() {
    const h = location.hostname;
    if (h === "open.spotify.com") {
      const title = txt('[data-testid="context-item-info-title"]') || txt('[data-testid="now-playing-widget"] a');
      const artist = txt('[data-testid="context-item-info-artist"]');
      if (artist) return { title, artist, album: "" };
    }
    if (h === "music.youtube.com") {
      const title = txt("ytmusic-player-bar .title");
      // Byline reads "Artist • Album • Year"
      const parts = txt("ytmusic-player-bar .byline").split("\u2022").map(s => s.trim()).filter(Boolean);
      if (parts[0]) return { title, artist: parts[0], album: parts.length > 2 ? parts[1] : "" };
    }
    return null;
  }

  function check() {
    if (document.hidden) return;
    const meta = fromMediaSession() || fromDom();
    if (!meta) return;
    const key = `${meta.artist}|${meta.album || meta.title}`.toLowerCase();
    if (key === lastKey) return;
    lastKey = key;
    // Dismissing the badge hides it for that album (or that artist when the player gives no album).
    const uiKey = meta.album ? key : meta.artist.toLowerCase();
    try {
      chrome.runtime.sendMessage({ type: "nowPlaying", meta }, (res) => {
        if (chrome.runtime.lastError) return;
        if (key !== lastKey) return; // track changed while we were searching
        window.__vinylAeUI?.showNowPlaying(uiKey, res);
      });
    } catch (_) {
      clearInterval(timer); // extension was updated or removed: stop quietly
    }
  }

  const timer = setInterval(check, POLL_MS);
  document.addEventListener("visibilitychange", check);
  check();
})();

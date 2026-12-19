import {
  searchCatalog, productUrl, searchUrl, whatsappUrl, formatPrice, overlap,
  getCrate, addToCrate, removeFromCrate, getSettings, parseTitle, STORES
} from "../src/lib/catalog.js";

const $ = (s) => document.querySelector(s);
const storeOf = (id) => STORES.find(s => s.id === id) || STORES[0];

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const k of kids) if (k) n.appendChild(k);
  return n;
}

const a = (text, href, cls = "btn") => el("a", { class: cls, href, target: "_blank", rel: "noopener", text });

function thumb(src) {
  return src ? el("img", { src: src + (src.includes("?") ? "&" : "?") + "width=120", alt: "" }) : el("img", { alt: "" });
}

async function row(item, campaign, { why = "", inCrate = false } = {}) {
  const { country } = await getSettings();
  const url = productUrl(storeOf(item.store), item.handle, campaign, country);
  const btns = el("div", { class: "btns" });
  if (item.available === false) btns.appendChild(a("Notify me on WhatsApp", whatsappUrl(item.title, url), "btn primary"));
  else btns.appendChild(a(campaign === "gift-finder" ? "View gift" : "View on vinyl", url, "btn primary"));
  if (inCrate) {
    btns.appendChild(el("button", { class: "btn", text: "Remove", onclick: async () => { await removeFromCrate(item.store, item.handle); renderCrate(); } }));
  } else {
    btns.appendChild(el("button", { class: "btn", text: "Save to crate", onclick: async (e) => { await addToCrate(item); e.currentTarget.textContent = "Saved"; } }));
  }
  return el("div", { class: "item" },
    thumb(item.image),
    el("div", { class: "meta" },
      el("div", { class: "t", text: item.album || item.title }),
      item.artist ? el("div", { class: "a", text: item.artist }) : null,
      item.available === false ? el("div", { class: "oos", text: "Sold out right now" })
        : item.price ? el("div", { class: "p", text: formatPrice(item) }) : null,
      why ? el("div", { class: "why", text: why }) : null,
      item.store === "arabic" ? el("div", { class: "src", text: "from Arabic Vinyls" }) : null,
      btns
    )
  );
}

async function render(container, items, campaign, opts = {}) {
  container.replaceChildren();
  for (const it of items) container.appendChild(await row(it, campaign, { ...opts, why: it.why || "" }));
}

// Tabs
document.querySelectorAll("nav button").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll("nav button").forEach(x => x.setAttribute("aria-selected", String(x === b)));
  document.querySelectorAll("main section").forEach(s => { s.hidden = s.id !== `tab-${b.dataset.tab}`; });
  if (b.dataset.tab === "crate") renderCrate();
}));

// 1. Search
$("#search-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = $("#q").value.trim();
  const box = $("#search-results");
  if (!q) return;
  box.replaceChildren(el("p", { class: "status", text: "Searching..." }));
  try {
    const items = await searchCatalog(q, { limit: 8 });
    if (!items.length) {
      const { country } = await getSettings();
      box.replaceChildren(el("p", { class: "empty", text: "No vinyl found. Try the artist's name only." }), a("Search on vinyl.ae", searchUrl(q, "popup-search", country)));
      return;
    }
    await render(box, items, "popup-search");
  } catch (_) {
    box.replaceChildren(el("p", { class: "empty", text: "Couldn't reach vinyl.ae. Check your connection and try again." }));
  }
});

// 3. Gift finder: read artist names from the open playlist/profile page.
function readArtistsFromPage() {
  const sel = [
    'a[href^="/artist/"]', 'a[href*="open.spotify.com/artist/"]',          // Spotify
    'a[href*="channel/UC"]', 'a[href^="browse/UC"]',                         // YouTube Music
    'a[href*="music.apple.com/"][href*="/artist/"]', 'a[href*="/artist/"]'   // Apple Music
  ].join(",");
  const counts = new Map();
  document.querySelectorAll(sel).forEach(n => {
    const name = (n.textContent || "").trim();
    if (!name || name.length > 60 || /^(artist|artists|see all)$/i.test(name)) return;
    counts.set(name, (counts.get(name) || 0) + 1);
  });
  return [...counts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 10).map(([n]) => n);
}

$("#gift-scan").addEventListener("click", async () => {
  const status = $("#gift-status");
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readArtistsFromPage });
    if (!result?.length) {
      status.textContent = "No artists found on this page. Open a playlist or profile, or type artists below.";
      return;
    }
    $("#gift-artists").value = result.join(", ");
    status.textContent = `Found ${result.length} artists. Press "Find gifts".`;
  } catch (_) {
    status.textContent = "This page can't be read. Type a few artists below instead.";
  }
});

$("#gift-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const artists = $("#gift-artists").value.split(",").map(s => s.trim()).filter(Boolean).slice(0, 10);
  const status = $("#gift-status");
  const box = $("#gift-results");
  if (!artists.length) { status.textContent = "Add at least one artist."; return; }
  status.textContent = "Looking for records in stock...";
  box.replaceChildren();
  const btn = e.submitter; if (btn) btn.disabled = true;
  try {
    const picks = [];
    const seen = new Set();
    const lists = await Promise.all(artists.map(name => searchCatalog(name, { limit: 6 }).then(r => [name, r]).catch(() => [name, []])));
    for (const [name, results] of lists) {
      results
        .filter(r => r.available && overlap(r.artist, name) >= 0.6)
        .slice(0, 2)
        .forEach(r => {
          const k = r.store + r.handle;
          if (seen.has(k)) return;
          seen.add(k);
          picks.push({ ...r, why: `Because they listen to ${name}` });
        });
    }
    if (!picks.length) {
      status.textContent = "Nothing in stock for these artists right now. Try different artists, or browse new arrivals on vinyl.ae.";
      return;
    }
    status.textContent = `${picks.length} gift ideas in stock. You can add the gift option in your cart.`;
    await render(box, picks.slice(0, 8), "gift-finder");
  } finally {
    if (btn) btn.disabled = false;
  }
});

// Crate
async function renderCrate() {
  const box = $("#crate-list");
  const crate = await getCrate();
  if (!crate.length) {
    box.replaceChildren(el("p", { class: "empty", text: "Nothing saved yet. Use \"Save to crate\" on any record." }));
    return;
  }
  box.replaceChildren(el("p", { class: "status", text: "Checking stock..." }));
  // Refresh live stock for each saved record via its product JSON.
  const fresh = await Promise.all(crate.map(async c0 => {
    const c = { ...c0, ...parseTitle(c0.title) };
    try {
      const r = await fetch(`${storeOf(c.store).base}/products/${c.handle}.js`, { credentials: "omit" });
      if (!r.ok) return { ...c, available: false };
      const p = await r.json();
      return { ...c, available: !!p.available };
    } catch (_) { return c; }
  }));
  await render(box, fresh, "crate", { inCrate: true });
}

// Settings
(async () => {
  const s = await getSettings();
  $("#country").value = s.country;
  $("#badge").checked = s.badge;
})();
$("#country").addEventListener("change", e => chrome.storage.sync.set({ country: e.target.value }));
$("#badge").addEventListener("change", e => chrome.storage.sync.set({ badge: e.target.checked }));

// Shared on-page UI (shadow DOM, so host page styles never leak in or out).
// Loaded as a content script on music sites and injected on demand for right-click search.
(() => {
  if (window.__vinylAeUI) return;

  const CSS = `
    :host { all: initial; }
    .wrap { position: fixed; right: 20px; bottom: 96px; z-index: 2147483646; width: 320px;
      font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #141414; background: #fff; border-radius: 14px; box-shadow: 0 10px 34px rgba(0,0,0,.28);
      overflow: hidden; animation: in .22s ease-out; }
    @keyframes in { from { transform: translateY(12px); opacity: 0 } to { transform: none; opacity: 1 } }
    .head { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: #141414; color: #fff; }
    .disc { width: 18px; height: 18px; border-radius: 50%; background: radial-gradient(circle, #d2373c 0 22%, #141414 23% 28%, #2b2b2b 29% 100%); border: 1px solid #555; flex: none; }
    .head b { font-size: 13px; flex: 1; }
    .x { all: unset; cursor: pointer; color: #bbb; font-size: 18px; line-height: 1; padding: 0 4px; }
    .x:hover { color: #fff; }
    .body { padding: 10px 12px 12px; max-height: 360px; overflow: auto; }
    .lead { margin: 0 0 8px; color: #555; }
    .item { display: flex; gap: 10px; align-items: center; padding: 6px 0; border-top: 1px solid #eee; }
    .item:first-of-type { border-top: 0; }
    .item img { width: 52px; height: 52px; object-fit: cover; border-radius: 6px; background: #f2f2f2; flex: none; }
    .meta { flex: 1; min-width: 0; }
    .t { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .a { color: #666; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .p { font-weight: 600; margin-top: 2px; }
    .oos { color: #a0522d; font-weight: 600; margin-top: 2px; }
    .src { color: #999; font-size: 11px; }
    .btns { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
    a.btn, button.btn { all: unset; cursor: pointer; padding: 5px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    a.btn.primary { background: #141414; color: #fff; }
    a.btn.primary:hover { background: #333; }
    button.btn.ghost { border: 1px solid #ccc; color: #141414; }
    button.btn.ghost:hover { border-color: #141414; }
    .more { display: block; margin-top: 10px; text-align: center; color: #141414; font-weight: 600; text-decoration: underline; }
    .empty { color: #555; }
  `;

  let host = null;
  let root = null;

  function ensure() {
    if (host && document.documentElement.contains(host)) return;
    host = document.createElement("div");
    host.id = "vinyl-ae-extension-root";
    root = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = CSS;
    root.appendChild(style);
    document.documentElement.appendChild(host);
  }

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

  function link(text, href, cls) {
    return el("a", { class: `btn ${cls}`, href, target: "_blank", rel: "noopener", text });
  }

  function itemRow(it, campaignLabel) {
    const saveBtn = el("button", {
      class: "btn ghost", text: "Save to crate",
      onclick: (e) => {
        chrome.runtime.sendMessage({ type: "saveToCrate", item: it });
        e.currentTarget.textContent = "Saved";
      }
    });
    const btns = el("div", { class: "btns" },
      it.available ? link("View on vinyl", it.url, "primary") : link("Notify me on WhatsApp", it.notifyUrl, "primary"),
      saveBtn
    );
    return el("div", { class: "item" },
      it.image ? el("img", { src: it.image + (it.image.includes("?") ? "&" : "?") + "width=120", alt: "" }) : null,
      el("div", { class: "meta" },
        el("div", { class: "t", text: it.album || it.title }),
        it.artist ? el("div", { class: "a", text: it.artist }) : null,
        it.available ? el("div", { class: "p", text: it.priceText || "In stock" }) : el("div", { class: "oos", text: "Sold out right now" }),
        it.store === "arabic" ? el("div", { class: "src", text: "from Arabic Vinyls" }) : null,
        btns
      )
    );
  }

  function panel(title, bodyKids) {
    ensure();
    root.querySelector(".wrap")?.remove();
    const wrap = el("div", { class: "wrap", role: "dialog", "aria-label": title },
      el("div", { class: "head" },
        el("span", { class: "disc" }),
        el("b", { text: title }),
        el("button", { class: "x", title: "Close", "aria-label": "Close", text: "\u00d7", onclick: () => close(true) })
      ),
      el("div", { class: "body" }, ...bodyKids)
    );
    root.appendChild(wrap);
  }

  let dismissedKey = null;
  let currentKey = null;
  function close(byUser) {
    root?.querySelector(".wrap")?.remove();
    if (byUser) dismissedKey = currentKey;
  }

  window.__vinylAeUI = {
    // Badge for the album playing on a streaming site.
    showNowPlaying(key, match) {
      currentKey = key;
      if (dismissedKey === key) return;
      if (!match) return close(false);
      if (match.kind === "exact") {
        const it = match.item;
        panel(it.available ? "Own this album on vinyl" : "This album on vinyl", [itemRow(it)]);
      } else {
        panel(`${match.artist} on vinyl`, [
          el("p", { class: "lead", text: "We don't have this album, but these records by the same artist are on vinyl.ae:" }),
          ...match.items.map(i => itemRow(i)),
          el("a", { class: "more", href: match.moreUrl, target: "_blank", rel: "noopener", text: `All ${match.artist} records` })
        ]);
      }
    },
    hide() { close(false); },
    // Panel for right-click search results.
    showResults(query, items, moreUrl) {
      currentKey = "search:" + query;
      dismissedKey = null;
      const kids = items.length
        ? items.map(i => itemRow(i))
        : [el("p", { class: "empty", text: `No vinyl found for "${query}". Try fewer words, or the artist's name.` })];
      kids.push(el("a", { class: "more", href: moreUrl, target: "_blank", rel: "noopener", text: "See all results on vinyl.ae" }));
      panel(`On vinyl: ${query.length > 28 ? query.slice(0, 28) + "\u2026" : query}`, kids);
    }
  };
})();

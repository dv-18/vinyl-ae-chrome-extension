import {
  searchCatalog, matchNowPlaying, productUrl, searchUrl, whatsappUrl,
  formatPrice, addToCrate, getSettings, STORES
} from "./lib/catalog.js";

const MENU_ID = "vinyl-ae-find";

chrome.runtime.onInstalled.addListener((details) => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Find \"%s\" on vinyl at vinyl.ae",
    contexts: ["selection"]
  });
  if (details.reason === "install") {
    chrome.tabs.create({ url: "https://www.vinyl.ae/?utm_source=chrome-extension&utm_medium=extension&utm_campaign=install" });
  }
});

function storeOf(id) { return STORES.find(s => s.id === id) || STORES[0]; }

async function decorate(item, campaign) {
  const { country } = await getSettings();
  const url = productUrl(storeOf(item.store), item.handle, campaign, country);
  return {
    ...item,
    url,
    priceText: formatPrice(item),
    notifyUrl: item.available ? "" : whatsappUrl(item.title, url)
  };
}

// Right-click on selected text: show results in a panel on the page.
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID || !info.selectionText) return;
  const query = info.selectionText.trim().slice(0, 120);
  const { country } = await getSettings();
  const fallback = searchUrl(query, "right-click", country);
  try {
    const results = await searchCatalog(query, { limit: 6 });
    const items = await Promise.all(results.slice(0, 6).map(r => decorate(r, "right-click")));
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["src/content/ui.js"] });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (q, list, more) => window.__vinylAeUI.showResults(q, list, more),
      args: [query, items, fallback]
    });
  } catch (_) {
    // Pages like the Chrome Web Store block scripts: open the search instead.
    chrome.tabs.create({ url: fallback });
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (msg?.type === "nowPlaying") {
      const { badge } = await getSettings();
      if (!badge) return sendResponse(null);
      const m = await matchNowPlaying(msg.meta);
      if (!m) return sendResponse(null);
      if (m.kind === "exact") return sendResponse({ kind: "exact", item: await decorate(m.item, "now-playing") });
      const { country } = await getSettings();
      return sendResponse({
        kind: "artist",
        artist: m.artist,
        items: await Promise.all(m.items.map(i => decorate(i, "now-playing"))),
        moreUrl: searchUrl(m.artist, "now-playing", country)
      });
    }
    if (msg?.type === "saveToCrate") {
      await addToCrate(msg.item);
      return sendResponse({ ok: true });
    }
    sendResponse(null);
  })().catch(() => sendResponse(null));
  return true; // async response
});

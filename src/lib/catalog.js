// Catalogue lookups against the public Shopify storefront search of vinyl.ae
// and arabicvinyls.com. No API keys: uses /search/suggest.json and /cart.js.

export const STORES = [
  { id: "vinyl", name: "vinyl.ae", base: "https://www.vinyl.ae" },
  { id: "arabic", name: "Arabic Vinyls", base: "https://www.arabicvinyls.com" }
];

export const WHATSAPP_NUMBER = "971585678091";

const CACHE_MINUTES = 30;
const EXCLUDE_TYPES = /\b(cd|cassette|turntable|cartridge|stylus|speaker|headphone|preamp|accessor)/i;

export async function getSettings() {
  const d = await chrome.storage.sync.get({ country: "", badge: true });
  return d;
}

function withCountry(url, country) {
  if (!country) return url;
  const u = new URL(url);
  u.searchParams.set("country", country);
  return u.toString();
}

export function productUrl(store, handle, campaign, country) {
  const u = new URL(`${store.base}/products/${handle}`);
  u.searchParams.set("utm_source", "chrome-extension");
  u.searchParams.set("utm_medium", "extension");
  u.searchParams.set("utm_campaign", campaign);
  if (country) u.searchParams.set("country", country);
  return u.toString();
}

export function searchUrl(query, campaign, country) {
  const u = new URL(`${STORES[0].base}/search`);
  u.searchParams.set("q", query);
  u.searchParams.set("type", "product");
  u.searchParams.set("utm_source", "chrome-extension");
  u.searchParams.set("utm_medium", "extension");
  u.searchParams.set("utm_campaign", campaign);
  if (country) u.searchParams.set("country", country);
  return u.toString();
}

export function whatsappUrl(title, url) {
  const text = `Hi vinyl.ae, please let me know when this is back in stock: ${title} ${url}`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

async function cached(key, fn) {
  const area = chrome.storage.session || chrome.storage.local;
  const hit = (await area.get(key))[key];
  if (hit && Date.now() - hit.t < CACHE_MINUTES * 60000) return hit.v;
  const v = await fn();
  try { await area.set({ [key]: { t: Date.now(), v } }); } catch (_) { /* quota: ignore */ }
  return v;
}

async function getCurrency(store, country) {
  return cached(`cur:${store.id}:${country}`, async () => {
    try {
      const r = await fetch(withCountry(`${store.base}/cart.js`, country), { credentials: "omit" });
      const j = await r.json();
      return j.currency || "";
    } catch (_) { return ""; }
  });
}

// Normalise a string for matching: lowercase, strip accents, punctuation and edition noise.
export function norm(s) {
  return (s || "")
    .toLowerCase()
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\((?:[^)]*(?:remaster|edition|anniversary|deluxe|version|vinyl|lp)[^)]*)\)/g, " ")
    .replace(/\b(remaster(ed)?|deluxe|edition|expanded|vinyl|lp)\b/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(s) { return new Set(norm(s).split(" ").filter(w => w.length > 1 || /\p{Script=Arabic}/u.test(w))); }

export function overlap(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let n = 0; for (const t of A) if (B.has(t)) n++;
  return n / Math.min(A.size, B.size);
}

// vinyl.ae titles look like "Album (Vinyl LP) | Artist - Vinyl".
export function parseTitle(title) {
  const clean = (title || "")
    .replace(/\s*-\s*Vinyl\s*$/i, "")
    .replace(/\s*\((?:\d+\s*x\s*)?(?:12"?\s*)?(?:vinyl\s*)?(?:\d*\s*LP|vinyl)\)/gi, "");
  const i = clean.lastIndexOf(" | ");
  if (i === -1) return { album: clean, artist: "" };
  return { album: clean.slice(0, i), artist: clean.slice(i + 3) };
}

async function suggest(store, query, country, limit = 8) {
  const u = new URL(`${store.base}/search/suggest.json`);
  u.searchParams.set("q", query);
  u.searchParams.set("resources[type]", "product");
  u.searchParams.set("resources[limit]", String(limit));
  if (country) u.searchParams.set("country", country);
  const r = await fetch(u.toString(), { credentials: "omit" });
  if (!r.ok) return [];
  const j = await r.json();
  return (j.resources?.results?.products || [])
    .filter(p => !EXCLUDE_TYPES.test(p.type || "") && !/\(cd\)|\bcd\b\s*\|/i.test(p.title || ""))
    .map(p => ({
      store: store.id,
      storeName: store.name,
      title: p.title,
      handle: p.handle,
      image: p.featured_image?.url || p.image || "",
      price: p.price,
      available: !!p.available,
      ...parseTitle(p.title)
    }));
}

// Search both stores; vinyl.ae first, Arabic Vinyls fills gaps. Dedupes by album+artist.
export async function searchCatalog(query, { limit = 8 } = {}) {
  const q = (query || "").trim().slice(0, 120);
  if (!q) return [];
  const { country } = await getSettings();
  return cached(`q:${country}:${norm(q)}:${limit}`, async () => {
    const lists = await Promise.all(STORES.map(async s => {
      try {
        const [items, currency] = await Promise.all([suggest(s, q, country, limit), getCurrency(s, country)]);
        return items.map(it => ({ ...it, currency }));
      } catch (_) { return []; }
    }));
    // Shopify search is fuzzy: rank by word overlap with the query and drop
    // unrelated filler when relevant records exist.
    const scored = lists.flat().map((it, i) => ({ it, i, s: overlap(q, `${it.album} ${it.artist}`) }));
    const anyRelevant = scored.some(x => x.s >= 0.5);
    const ranked = scored
      .filter(x => !anyRelevant || x.s > 0)
      .sort((a, b) => (b.s - a.s) || (a.i - b.i))
      .map(x => x.it);
    const seen = new Set(); const out = [];
    for (const it of ranked) {
      const k = norm(it.album) + "|" + norm(it.artist);
      if (seen.has(k)) continue;
      seen.add(k); out.push(it);
    }
    return out;
  });
}

// Find the best match for a playing track: exact album if we have it,
// otherwise other records by the same artist.
export async function matchNowPlaying({ artist, album, title }) {
  artist = (artist || "").split(/,|&| feat\.? | ft\.? /i)[0].trim();
  const albumName = album || title || "";
  if (!artist) return null;
  let results = albumName ? await searchCatalog(`${albumName} ${artist}`) : [];
  let exact = results.find(r => overlap(r.artist, artist) >= 0.6 && overlap(r.album, albumName) >= 0.6);
  if (exact) return { kind: "exact", item: exact };
  results = await searchCatalog(artist);
  const byArtist = results.filter(r => overlap(r.artist, artist) >= 0.6);
  if (byArtist.length) return { kind: "artist", artist, items: byArtist.slice(0, 3) };
  return null;
}

export function formatPrice(item) {
  if (!item.price) return "";
  const n = Number(item.price);
  const amount = Number.isInteger(n) ? String(n) : n.toFixed(2);
  return item.currency ? `${item.currency} ${amount}` : amount;
}

// The crate: records the user saved, kept locally in chrome.storage.local.
export async function getCrate() {
  return (await chrome.storage.local.get({ crate: [] })).crate;
}
export async function addToCrate(item) {
  const crate = await getCrate();
  if (!crate.some(c => c.handle === item.handle && c.store === item.store)) {
    crate.unshift({ store: item.store, handle: item.handle, title: item.title, image: item.image, savedAt: Date.now() });
    await chrome.storage.local.set({ crate: crate.slice(0, 100) });
  }
  return true;
}
export async function removeFromCrate(store, handle) {
  const crate = (await getCrate()).filter(c => !(c.store === store && c.handle === handle));
  await chrome.storage.local.set({ crate });
}

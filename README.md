<p align="center">
  <a href="https://vinyl.ae"><img src="icons/icon128.png" width="96" height="96" alt="vinyl.ae"></a>
</p>

<h1 align="center">vinyl.ae: Own It on Vinyl</h1>

<p align="center">
  The official Chrome extension from <a href="https://vinyl.ae"><strong>vinyl.ae</strong></a>, the online vinyl record store in the UAE.<br>
  Brand new, factory sealed vinyl records, turntables and audio accessories, delivered across the UAE, the GCC and worldwide.
</p>

<p align="center">
  <a href="https://vinyl.ae">Website</a> ·
  <a href="https://vinyl.ae/collections/all">Shop vinyl records</a> ·
  <a href="https://arabicvinyls.com">Arabic vinyl records</a> ·
  <a href="https://vinyl.ae/pages/contact">Contact</a> ·
  <a href="https://vinyl.ae/pages/chrome-extension-privacy">Privacy</a>
</p>

---

A Manifest V3 Chrome extension published by [vinyl.ae](https://vinyl.ae) with three features:

1. **Now playing badge**: on the Spotify, YouTube Music and Apple Music web players, shows whether the album playing is on vinyl at vinyl.ae (or other records by that artist), with price and a buy link.
2. **Right-click search**: select any album or artist name on any page, right-click, choose "Find on vinyl at vinyl.ae". Results show in a panel on the page.
3. **Gift finder**: reads artist names from a playlist or profile page (or typed in) and suggests in-stock records.

Plus a **crate** (saved records, with live stock checks and a WhatsApp "notify me" button for sold-out records) and **settings** (shop country, badge on or off).

Searches cover vinyl.ae and arabicvinyls.com through their public Shopify storefront search (`/search/suggest.json`, `/cart.js`, `/products/<handle>.js`). No API keys, no backend, no analytics. Every link carries `utm_source=chrome-extension&utm_medium=extension&utm_campaign=<feature>` so the traffic shows up in Shopify and GA4.

## Files
```
manifest.json
src/background.js        service worker: context menu, now-playing lookups
src/lib/catalog.js       store search, matching, ranking, crate storage
src/content/ui.js        on-page panel (shadow DOM)
src/content/player.js    reads what's playing on music web players
popup/                   toolbar popup (search, gift finder, crate, settings)
icons/                   16/32/48/128 icons
store/                   Chrome Web Store listing copy, privacy page text, screenshots, promo tile
```

## Try it locally
1. Open `chrome://extensions`, switch on **Developer mode**.
2. Click **Load unpacked** and choose this folder.
3. Play an album on open.spotify.com, right-click a selected album name on any page, or open the toolbar popup.

## Publish to the Chrome Web Store
1. **Privacy page first**: create a Shopify page with handle `chrome-extension-privacy` using `store/PRIVACY_PAGE.md`. The listing and the popup link to it.
2. **Developer account**: register at https://chrome.google.com/webstore/devconsole (one-time registration fee). Use a vinyl.ae Google account so the publisher is the business.
3. **Verify vinyl.ae as the publisher website**: in the dashboard's Account section, add https://vinyl.ae and verify it through Google Search Console (vinyl.ae is already a Search Console property). This shows vinyl.ae as the verified publisher on the listing.
4. **Upload** `vinyl-ae-extension-v1.0.0.zip`.
5. **Store listing and privacy tabs**: paste from `store/STORE_LISTING.md`; upload the three screenshots, the 440x280 promo tile and the 128 icon.
6. Submit for review. Reviews for extensions with content scripts on named sites usually take a few days.

## After it's live (for the backlink and traffic)
- Add a page on vinyl.ae (for example `/pages/chrome-extension`) with the "Add to Chrome" link, and link it from the footer.
- Submit the listing to extension and shopping directories, and mention it in a blog post and newsletter. These links point at vinyl.ae and the listing.
- Track installs in the developer dashboard and traffic in GA4 or Shopify under source `chrome-extension`.

## Updating
Bump `version` in `manifest.json`, zip the folder (without `store/`, `.git`), upload a new package in the dashboard.

## Known limits
- The now-playing card reads the browser media session (Spotify, YouTube Music and Apple Music all set it), falling back to the player bar. If a player changes its page structure, the fallback may need a selector update.
- The Spotify player bar doesn't always expose the album name, so the card can show "other records by this artist" for an album vinyl.ae actually has. The exact match improves when the media session gives the album.
- Artist names spelled differently in different languages (Umm Kulthum vs Om Kolthoum) may not match in the gift finder. Store search itself handles many of these.

## About vinyl.ae
[vinyl.ae](https://vinyl.ae) is an online record store based in the UAE, selling brand new, factory sealed [vinyl records](https://vinyl.ae/collections/all), turntables and audio accessories, with delivery across the UAE, the GCC and worldwide. Arabic classics are also available at [Arabic Vinyls](https://arabicvinyls.com).

- Website: https://vinyl.ae
- Arabic records: https://arabicvinyls.com
- WhatsApp: [+971 58 567 8091](https://wa.me/vinyluae)
- Email: info@vinyl.ae

© vinyl.ae. All rights reserved.

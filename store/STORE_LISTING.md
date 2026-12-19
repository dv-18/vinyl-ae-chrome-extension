# Chrome Web Store listing: vinyl.ae: Own It on Vinyl

Paste these fields into the Chrome Web Store Developer Dashboard (Store listing, Privacy practices).

## Name
vinyl.ae: Own It on Vinyl

## Summary (max 132 characters)
See if the album you're streaming is on vinyl, search any album with a right-click, and find vinyl gifts for a friend.

## Category
Shopping

## Language
English

## Description

Love an album? Own it on vinyl.

vinyl.ae: Own It on Vinyl connects the music you stream with brand new, factory sealed records from vinyl.ae, the online record store in the UAE, with delivery across the GCC and worldwide.

WHILE YOU LISTEN
Play an album on the Spotify, YouTube Music or Apple Music web player. If vinyl.ae has it on vinyl, a small card shows the record, its price and a link to buy. If that exact album isn't in stock, you'll see other records by the same artist. Close the card and it stays out of your way for that album.

RIGHT-CLICK ANY ALBUM
Reading a review, a "best albums" list or a friend's post? Select an album or artist name, right-click and choose "Find on vinyl at vinyl.ae". Matching records appear right on the page.

GIFT FINDER
Not sure what record to buy someone? Open their public playlist or profile on a music web player and press "Read artists from this page", or type a few artists they love. The extension suggests records that are in stock right now, so you can order a gift they'll actually play.

YOUR CRATE
Save records to your crate as you browse. Sold out? Tap "Notify me on WhatsApp" and the vinyl.ae team will let you know when it's back.

ARABIC RECORDS TOO
Searches include Arabic Vinyls, so classics from Om Kolthoum, Fairuz and more show up alongside everything else.

PRIVATE BY DESIGN
No account, no tracking and no ads. The extension only sends the words you search (or the artist and album playing) to vinyl.ae and arabicvinyls.com to look up records. Your crate stays in your browser.

vinyl.ae: brand new, sealed vinyl records, turntables and audio accessories.
https://vinyl.ae

## Website / support URLs
- Official website (homepage URL): https://vinyl.ae
- Support URL: https://vinyl.ae/pages/contact
- Privacy policy URL: https://vinyl.ae/pages/chrome-extension-privacy

## Single purpose (Privacy practices tab)
Help users find vinyl records from vinyl.ae (and its Arabic records store, arabicvinyls.com) that match music they are listening to, reading about, or choosing as a gift.

## Permission justifications
- storage: Saves the user's settings (country, badge on or off), their saved crate of records, and a short-lived cache of search results so the same album isn't looked up twice.
- contextMenus: Adds the "Find on vinyl at vinyl.ae" item when the user right-clicks selected text.
- activeTab: After the user clicks the context menu item or the toolbar popup, lets the extension show results on the current page or read artist names from it for the gift finder. Only runs on the user's action.
- scripting: Injects the results panel into the current page after a right-click search, and reads artist names from the current page when the user presses "Read artists from this page".
- Host permission vinyl.ae, www.vinyl.ae, arabicvinyls.com, www.arabicvinyls.com: Looks up records, prices and stock using the stores' public search (search/suggest.json, cart.js for the currency, products/*.js for crate stock).
- Content scripts on open.spotify.com, music.youtube.com, music.apple.com: Read the artist and album name of the track currently playing (from the browser's media session or the player bar) to check whether vinyl.ae has it on vinyl, and show the small card.

## Remote code
No. All code is in the package. No remote scripts are loaded or evaluated.

## Data usage (Privacy practices tab)
Tick: "Website content" only (artist and album names read from the music player page or selected text, sent to vinyl.ae and arabicvinyls.com to search).
Do not tick: personally identifiable info, health, financial, authentication, personal communications, location, web history, user activity.
Certify:
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

## Graphics
- Icon 128x128: icons/icon128.png
- Screenshots 1280x800: store/screenshot-1-gift-finder.png, store/screenshot-2-right-click.png, store/screenshot-3-search.png
- Small promo tile 440x280: store/promo-small-440x280.png
Replace the extension icon with the vinyl.ae logo mark before submitting if you prefer the real logo.

# Masa GCG Hub maintenance guide

Start with the setting in the table. Edit shared defaults once and keep page-specific overrides local. Save as UTF-8 and preserve filename case.

## Common changes

| Change | Edit | Details |
| --- | --- | --- |
| Enable a set | data/sets.csv | Use a unique set code and Y or N in every feature column. AAPreview controls preview access. |
| Page URLs and shared timing | js/site-config.js | Paths start at the site root. Use GCGSite.page for named destinations and GCGSite.url for files. Keep HTML fallback links valid if a page is renamed. |
| Navigation labels and tabs | js/shared-header.js | Keep tab IDs aligned with the homepage sections. |
| Image folders, branding, formats and reveal suffixes | js/image-config.js | Use forward slashes and no trailing slash on folder names. The first two formats are tried for proxy artwork. |
| Card JSON, tokens, pairing CSV, pricing, avatars and chat emoji data | js/card-data.js | Paths are independent of the current page. The loader shares in-flight requests and allows later retries. |
| Search, filters and ID order | js/card-search.js | Exact names come first. EB follows other sets in ID order. Deck Builder adds pilot, keyword, trait and token matches. Proxy Maker accepts words in different fields. |
| Public Supabase settings | js/admin-config.js | Shared by connected tools. Never publish secret or service-role keys. |
| Shared colours and styles | css/site-colours.css, css/shared-header.css, css/gcg-theme.css | The theme includes Deck Builder dialog layers. Keep responsive overrides inside their media queries. |

## Features

| Area | Main settings and files |
| --- | --- |
| Homepage and news | js/index-app.js controls thumbnail framing, news endpoint and post count. worker/news-worker.js is a separate deployment. css/pages/site-foundation.css is shared with brackets and promos. |
| Deck Builder | DeckBuilder/js/config.js holds card limits, type order, colours and batch sizes. DeckBuilder/css/00-layout-settings.css controls spacing. Column defaults are in DeckBuilder/js/04-startup-and-export.js. Saved browser preferences override those defaults. |
| Proxy Maker | js/proxy-maker.js controls print dimensions in mm, DPI, limits and timeouts. css/pages/proxy-maker.css controls the interface. |
| Reveal and AA/SP viewers | js/set-viewer.js and css/pages/set-viewer.css use the body data-viewer value. Preserve AASP right-click behaviour and the Reveals pointer rules. |
| Pairings and creator | js/pairing-data.js parses CSV records for both tools. js/GCGPairCreator-config.js selects the manually managed set and refresh interval. Confirm the backend supports another managed set before changing it. |
| Promo galleries | css/pages/promo-gallery.css contains shared settings. js/storepromos-app.js lists seasons. js/ex-base-resource-promos-app.js lists categories and discovery batch size. |
| Streams and chat | js/streams.js controls the refresh countdown, message limits, timings, avatars, reactions and emoji groups. js/giphy-config.js configures GIF searches. css/streams.css controls layout and colours. Force Refresh All sends a live command. |
| Gundam Race | js/gundamrace.js contains scenery and gameplay settings. css/gundamrace.css controls sizing. Both Race and Streams read data/Avatars.csv. |

## Adding a set

1. Put the JSON in DeckBuilder/Data and standard artwork in DeckBuilder/Cards under the set code. Keep tokens in the Tokens folder.
2. Add alternate artwork under images in the set folder. For example, DeckBuilder/Cards/GD06/GD06-001.webp and images/GD06/GD06-001.webp represent different artwork. Preserve both.
3. Supply the relevant thumbnail, reveal sheets and pairing CSV before enabling those features. The two sheet names for GD06 are GD06Reveal.webp and GD06_AASPReveal.webp.
4. Edit data/sets.csv directly. The legacy desktop scripts under Tools expect old JavaScript set lists. They do not maintain the active CSV.
5. Serve the repository root over HTTP. Check the enabled and disabled pages, direct set links, thumbnail and card images. Test both desktop and mobile widths.

## Before publishing

Check the diff and include new shared files alongside their consumers. Test 00 Gundam and GD07-039 in both catalogues. Try a saved deck, proxy selection and both reveal viewers. Local pages can still contact production services, so avoid live writes during testing. Publishing stays manual through GitHub Desktop.

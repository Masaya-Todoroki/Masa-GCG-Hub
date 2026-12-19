# Masa GCG Hub maintenance guide

Start with the setting in the table. Edit shared defaults once and keep page-specific overrides local. Save as UTF-8 and preserve filename case.

## Common changes

| Change | Edit | Details |
| --- | --- | --- |
| Enable a set | ImageUploader/Data/sets.csv | Use a unique set code and Y or N in every feature column. AAPreview controls preview access. |
| Page URLs and shared timing | js/site-config.js | Paths start at the site root. Use GCGSite.page for named destinations and GCGSite.url for files. Keep HTML fallback links valid if a page is renamed. |
| Navigation labels and tabs | js/shared-header.js | Keep tab IDs aligned with the homepage sections. |
| Image folders, branding, formats and reveal suffixes | js/image-config.js | Use forward slashes and no trailing slash on folder names. The first two formats are tried for proxy artwork. |
| Public data paths and R2 switch | js/card-data.js | The uploader Data folder holds card JSON, pairings, pricing, set flags and chat emoji data. The loader shares in-flight requests and allows later retries. |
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
| Gundam Race | js/gundamrace.js contains scenery and gameplay settings. css/gundamrace.css controls sizing. Race and Streams read the Worker avatar list, with data/Avatars.csv as a list fallback. |

## Public data on R2

Keep the ImageUploader/Data folder as the editable source. Sync-Images.bat compares both Images and Data with R2. The GitHub copies remain available for rollback with DATA_SETTINGS.useR2 set to false.

For initial rollout, upload data first, publish worker/assets-worker.mjs to the existing asset Worker with its GCG_ASSETS binding, then publish the website changes through GitHub Desktop. Check the data routes and affected pages before removing any Git copies. Never put credentials in Data.

After rollout, edit the uploader Data files and run Sync-Images.bat. The Worker caches public data for up to 30 seconds. Set visibility still comes from sets.csv, with a Y/N flag per feature.

## Adding a set

1. Add the card JSON to ImageUploader/Data/cards and artwork to ImageUploader/Images/cards under the set code. Token artwork belongs in Images/cards/Tokens.
2. Add alternate artwork under Images/alternate. Standard and alternate artwork can share filenames.
3. Supply thumbnails under Images/site-assets, reveal sheets under Images/reveals, and pairing CSVs under Data/pairings before enabling those features.
4. Edit Data/sets.csv with one unique set code and Y or N for each feature. Sync the files with Sync-Images.bat.
5. Check enabled and disabled pages, direct set links, thumbnails and card images. The website can cache public data for up to 30 seconds.

## Before publishing

Check the diff and include new shared files alongside their consumers. Test 00 Gundam and GD07-039 in both catalogues. Try a saved deck, proxy selection and both reveal viewers. Local pages can still contact production services, so avoid live writes during testing. Publishing stays manual through GitHub Desktop.

## Cloudflare image storage

Shared image URLs and the R2 switch live at the top of js/image-config.js. Website branding icons remain in images/Branding and DeckBuilder/images/Branding. Image files stay on disk as upload sources.

1. Run E:/GundamTCG/ImageUploader/Sync-Images.bat to upload the local images.
2. Manually deploy worker/assets-worker.mjs to the existing Cloudflare asset Worker, keeping its GCG_ASSETS binding.
3. Test the Worker and website locally, including Deck Builder and Proxy Maker PNG exports, before publishing through GitHub Desktop.
4. The .gitignore rules prevent new image files from being tracked. Previously tracked images remain tracked until explicitly removed from the Git index. After verifying R2 and the site, remove only migrated images from the index while keeping the local files.

Use the same sync tool for public data and images after the initial rollout.

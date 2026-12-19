# Masa GCG Hub development guide

## Working agreement

- Preserve existing functionality and visual styling unless the owner requests a change. Discuss significant design or functionality changes before implementation.
- Keep changes focused. Avoid unnecessary dependencies, new build steps and major architectural changes.
- Centralise frequently edited settings, URLs, limits, variables and feature toggles in clearly labelled configuration sections. Reuse shared configuration files across pages. Keep feature-specific settings with their feature.
- Always put owner-editable settings at the very top of each .js and .css file, after required directives, imports or a header comment. Use a clearly labelled configuration block in JavaScript and a labelled :root block of custom properties in CSS. Group related values and explain units, allowed values and scope. Follow DeckBuilder/css/00-layout-settings.css as an example.
- Define each shared setting once at the top of its shared source. Reuse existing helpers before adding equivalent logic. Keep the uploader Data/sets.csv authoritative when R2 data is enabled. Keep runtime state, derived values and contextual overrides where needed. Preserve CSS cascade and responsive behaviour when moving defaults.
- Prefer references over hardcoded values. Look for an existing configuration, data field, helper or CSS custom property first. Derive values from authoritative data where possible. When several tools need the same value or behaviour, share one definition and reference it from each consumer.
- For asset paths, use shared roots and path helpers that work from both root and nested pages. Derive set folders and filenames from set codes, card IDs and artwork types. Avoid scattered checks for individual sets or cards. Verify existing exceptions before replacing them and document any necessary overrides in one configuration section.
- Preserve existing card images, JSON, CSV files and other assets. Avoid bulk regeneration, renaming or reformatting unrelated files.
- The owner manages commits and publishing manually through GitHub Desktop. Never commit, push or deploy without explicit permission. This includes the news worker.
- After edits, briefly summarise changes, files modified, tests performed and potential issues or unverified behaviour.

## Static site and shared dependencies

- See CONFIGURATION.md for the maintenance map. Load js/site-config.js first, then js/image-config.js, js/card-data.js and js/set-config.js on set-driven pages. Use GCGSite.url for site-relative paths. Keep shared classic scripts in dependency order.
- Use js/card-search.js for Deck Builder and Proxy Maker matching, ranking, filters and ID sorting. Keep exact names first and related pilot matches after direct results. Use GCGImages for artwork and GCGData for set JSON, avatar lists and pairing paths.
- Keep both reveal pages on js/set-viewer.js and css/pages/set-viewer.css. Preserve each page's data-viewer value. Standard and alternate art can have identical filenames and different contents.
- Keep the shared site foundation before page styles and the shared promo gallery after promo page styles. The common theme includes nested Deck Builder dialog stacking.

- GitHub Pages serves HTML directly. Keep relative paths and exact filename case, including from nested pages. Preserve CNAME and .nojekyll.
- Check each HTML entry point for script order, shared globals and version query strings. Reuse js/shared-header.js, css/shared-header.css, css/gcg-theme.css and js/image-extension-fallback.js where applicable. Check other consumers before changing shared code.
- index.html combines js/index-app.js with js/home-*.js for navigation, latest news and tab deep links. The news tab and latest news share a cache and a separately hosted Cloudflare Worker (worker/news-worker.js).
- DeckBuilder/index.html loads ../js/set-config.js, local js/config.js and numbered scripts in order. Proxy Maker uses proxymaker.html and js/proxy-maker.js. Both share card assets with other tools.
- gdreveals.html and gdaasp.html use their matching app scripts. GCG-AAPairings.html uses the js/GCG-AAPairings-* scripts, data/<SET>Pairings.csv and data/AAPricing.csv. GCGPairCreator.html has separate configuration and app scripts.
- admin.html, the homepage, Pair Creator, streams.html and gundamrace.html load Supabase and js/admin-config.js. Keep privileged credentials out of public files. Preserve authorisation checks.
- Streaming and chat also use js/giphy-config.js, data/Avatars.csv and custom-emojis.json. Force Refresh All uses a Supabase command and a viewer countdown. Preserve the admin confirmation and the initial command baseline.

## Card sets

- ImageUploader/Data/sets.csv is the source of truth for availability when R2 data is enabled. The repository copy supports rollback. Add one unique row per set with two uppercase letters followed by at least two digits. Preserve the header and supply Y or N for every feature independently. A malformed row can prevent the entire file from loading.
- Load js/set-config.js before consumers. Use await window.GCGSets.enabled(column) with the exact feature name instead of duplicating set lists. Preserve valid URL selections and the newest enabled GD fallback in reveal viewers.
- Check ImageUploader/Data/cards/<SET>.json, Images/cards/<SET>/ and relevant alternate artwork and pairing data before enabling a feature. Preserve card IDs, variant suffixes, file extensions and fallback paths. Asset presence alone does not enable a set.

## Local verification

- Check git status before editing and review the diff and untracked files afterwards. Preserve unrelated work.
- Test locally where possible. Serve the repository root over HTTP (for example, python -m http.server 8000 --bind 127.0.0.1) so CSV and JSON fetches work. Open affected pages, check the console and network requests, and exercise shared consumers including nested paths when relevant.
- For set changes, check both enabled and disabled features, card images and default selections. Local pages may still contact live services. Avoid live writes during smoke tests.

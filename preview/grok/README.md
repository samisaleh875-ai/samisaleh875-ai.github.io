# Jannat Al-Quran — Digital Experience Preview

An isolated prototype of the visual direction supplied by the owner. This is a preview branch only.

## Current implementation

- Arabic RTL interface with midnight navy / metallic gold identity.
- Uses existing repository artwork and category thumbnails from `brand/jannat-v1/`, `brand/jannat-live/`, and `cards-img/`.
- Responsive layout rules for narrow phones, tablets, and desktop widths.
- Eighteen category links routed to existing official site destinations.
- Mini radio control using the Cairo Quran Radio stream already listed in the official `radio.html` page; the full radio directory remains linked for station selection.
- Local-time clock and localized date.
- Lightweight animated ambient layer (golden particles), with reduced-motion support and pause while the tab is hidden.
- Restores the last selected preview surah locally on the same browser.
- Four preview palette choices plus light/dark mode.
- Reader panel provides all 114 surah names, surah search, verse pagination, and previous/next surah navigation. It reads verses from the existing `app/data/quran.json` file at runtime and restores the last selected surah/verse locally. It does not copy, rewrite, or modify Quran text.
- Search is limited to the category directory in this prototype and links to the official sections. Quick actions link to the existing official prayer-times, Qibla, revision, favorites, and surah-index pages.
- Assistant area is explicitly a UI demonstration and is not connected to an AI provider.
- Footer includes the owner-provided sadaqah wording and official legal/contact/app links.

## Safety and integrity boundaries

- No changes to `main`.
- No edits to sitemap, sitemap-index, robots, canonical, Quran data, or production pages.
- No invented visitor/download counters.
- No claims that the prototype assistant is a live AI service.
- No deployment to the production GitHub Pages site from this branch.

## Verified against the current main tree

The category routes and image assets used by the prototype were checked for existence in the repository tree; all relative links/assets were checked against the current main tree; no missing paths were found in the latest static scan. The radio stream URL was read from the official `radio.html` page. The Quran JSON file exists at `app/data/quran.json` (about 1.4 MB) and is loaded only when the reader approaches the viewport.

## Remaining work before calling this a complete Grok-level experience

1. Browser screenshot and interaction testing at 360, 390, 430, 768, 911, and 1366 px.
2. Test all category routes from the nested preview path.
3. Confirm radio playback in supported browsers and graceful fallback when blocked.
4. Test Quran JSON loading and verse display, including network failure.
5. Run a browser-level visual pass; JavaScript syntax and repository path checks pass, but no real browser screenshots have been captured yet.
6. Replace the assistant mock UI with a real provider adapter only after selecting an approved model/provider and securing its key server-side; never place secrets in browser code.
7. Connect prayer times, saved reading position, favorites, and account features to their existing production modules through explicit adapters.
8. Add visual screenshots and a test report to this PR before considering merge.

## Preview entry

`index.html`

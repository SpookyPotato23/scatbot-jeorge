# Scatbot Jeorge

A mobile-first, offline health log for bowel movements, rectal bleeding, paper roughness and associated symptoms. Built with React, TypeScript, Vite, Motion, Lucide, Recharts, IndexedDB and Workbox. Fonts and icons are bundled locally.

## Medical guidance

Seek prompt medical evaluation for rectal bleeding. Seek emergency care now for heavy or ongoing bleeding, black or tarry stools, fainting, dizziness, severe pain or other concerning symptoms. Do not wait for data or patterns before getting care.

## Development

Use Node 22.12+ or Node 24 and npm.

```sh
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Vitest analysis and IndexedDB tests using fake-indexeddb |
| `npm run build` | Type-check and generate the complete static site in `dist/` |
| `npm run preview` | Serve the latest production build locally |
| `npm run test:browser` | Playwright checks against the latest build on localhost port 4173 |

Build before browser tests. They use system Chromium at `/usr/bin/chromium` if available. Otherwise install Chromium with `npx playwright install chromium`. The service worker runs in production builds on HTTPS or localhost. Use a fresh browser profile for testing.

## Cloudflare Pages

Connect the existing Pages project to **SpookyPotato23/scatbot-jeorge** using Git integration.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | Repository root |
| Build command | `npm run build` |
| Output directory | `dist` |

Deploy the built directory at the origin root. No environment variables, server functions, API keys or Worker are required. The app uses one shell with in-app navigation. Pages provides its default SPA fallback because there is no top-level `404.html`. The service worker uses the same index fallback offline. The `public/_headers` file is copied into the output and sets a same-origin content security policy and service worker revalidation. Keep third-party injection and analytics disabled.

After deployment, check the manifest, Apple touch icon and service worker at the deployed origin. Open online, wait for the initial cache to finish, then test an offline relaunch. Updates are checked on registration and when the app returns to the foreground online. Accept **Update available · Reload** outside the Log screen to activate a waiting release. The asset cache is independent of IndexedDB.

## Install on iPhone

1. In Safari open the production HTTPS site and tap **Share**.
2. Choose **Add to Home Screen**, enable **Open as Web App** if shown, then tap **Add**.
3. Launch from the new home screen icon while online. Tap **Get started** and let the initial load finish.
4. If records were previously entered in Safari, export a JSON backup there first. An installed app can have separate storage. Restore the file in the installed app if needed.

## Records and privacy

- Log one movement per entry. Dates and times default to local time and can be changed. Bleeding starts at None. Unset sliders display a dash until selected. Choose **No movements** to record a day with zero movements. Blank dates stay missing.
- Open **History** from Home to select a date or range. Tap an entry to edit, duplicate or delete it.
- All records are in IndexedDB on the current device and origin. No accounts, telemetry, AI calls, server storage or sync. This app does not encrypt the database itself. Protect the device and any unencrypted exports.
- **Settings → Export JSON backup** saves every entry, no-movement date and appearance for the active mode. Store the file securely. **Restore from backup** validates the version, mode, dates, field ranges, IDs and day consistency before asking to replace that mode in a single transaction. Save a current backup first. CSV and printed summaries are for review.
- Demo data uses an independent IndexedDB key with synthetic examples. Switch modes to back up or delete each dataset separately. Demo backups cannot be restored into personal mode. Clearing website data, device storage eviction, removing the app or changing origins can make records unavailable.

## Reading Insights

The charts cover 7, 30 or 90 calendar days, or all time. Frequency counts entries. Severity and pain use daily maxima. Paper roughness, Bristol type, minutes and wipes use available daily averages. Straining uses any recorded yes. Stool distribution counts individual recorded types. Moving averages use at least three observed days in a trailing seven-calendar-day window inside the selected range.

Bleeding comparisons count each movement day once. Days with no movements contribute to movement frequency only. Missing values are excluded. Grouped rates require five days per group and show approximate 95% Wilson intervals on interaction. The change-date comparison includes the selected date in the later period. Previous-period comparisons use the preceding equal span. Both require seven paired days on each side.

Spearman correlations use average ranks for ties and compare daily factors against any bleeding and maximum bleeding severity. Estimates require 20 paired days, at least five days with and five without bleeding, and varying values. Approximate percentile intervals use 400 deterministic circular block bootstrap samples of consecutive observed days. Very unstable estimates are suppressed. These exploratory intervals do not correct for multiple comparisons, missingness, or all dependence over time. Associations and before-and-after changes cannot establish causation or diagnose a condition.

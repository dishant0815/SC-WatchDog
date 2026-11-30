# Changelog

Notable changes to SC WatchDog. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## 2026-11-30

### Fixed
- A failed news lookup looked like a clean result. In live mode, a NewsAPI error or timeout for a city returned no headlines, so that supplier showed *SECURE*. The scan now reports which cities couldn't be checked (`unchecked_cities` in the `/api/scan` response); those suppliers show *NOT CHECKED* and a banner says the results are incomplete, with a *Scan again* button.
- Before the first scan, every supplier read *SECURE* and the alert panel said "Global spectrum clear · Monitoring 24/7 news channels", though nothing had been checked and nothing runs in the background. Suppliers now read *NOT SCANNED* and the panel says no scan has run yet.
- During a scan the alert panel showed the "clear" state; it now shows a scanning state.
- When the scan route failed, the simulated fallback alert linked to google.com, said "Just now", and left the other four suppliers marked *SECURE*. It is now labelled as a simulated example everywhere, has no source link, and the other suppliers stay *NOT SCANNED*.

### Added
- 3 unit tests for feed failures (30 in total).

## 2026-11-27

### Added
- GitHub Actions CI on every push and pull request: lint, unit tests and a production build.
- README screenshot of a mock-mode scan (two alerts, $1.3M total estimated exposure), so reviewers can see the dashboard without opening the live demo.

## 2026-11-25

### Fixed
- Headline matching produced false alerts with dollar exposure. Substring matching flagged *ceasefire*, *fired*, *Chicago Fire* (the MLS team, returned by the Chicago supplier's city search), *strikes a deal* and *striker* as disruptions, and missed *quake*, *walkouts* and *wildfires*. Matching is now whole-word with the forms headlines use, plus a short list of non-disruption phrases. On the 11 look-alike headlines in the test suite, the old matcher raised 11 false alerts; the new one raises none.
- A news item without a title is now skipped instead of throwing during the scan.

### Added
- Vitest unit tests (`npm test`) for headline matching and the exposure model.
- `ROADMAP.md` (Now / Next / Later, each tied to a user problem) and this changelog; README notes this is a portfolio project on mock/public data.

## 2026-05-16 and earlier

- Ported from Create React App + Flask to a single Next.js 16 project deployed on Vercel.
- Live NewsAPI scan per supplier city, exposure model (daily revenue at risk × disruption days), client-side simulation fallback.
- Limitations section and live demo link in the README.

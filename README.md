# SC WatchDog — Supply Chain Risk Intelligence

[![CI](https://github.com/dishant0815/SC-WatchDog/actions/workflows/ci.yml/badge.svg)](https://github.com/dishant0815/SC-WatchDog/actions/workflows/ci.yml)

A web app that monitors a portfolio of suppliers for real-world disruption events (natural disasters, labor actions, transport stoppages) and surfaces actionable alerts with estimated financial impact to procurement managers.

**🔗 Live demo:** [sc-watch-dog.vercel.app](https://sc-watch-dog.vercel.app/) · [ROADMAP.md](./ROADMAP.md) · [CHANGELOG.md](./CHANGELOG.md)

> **Portfolio project on mock/public data.** Suppliers and revenue figures are fictional; headlines come from the public NewsAPI feed. There are no real customers or production users.

![SC WatchDog dashboard after a scan in mock mode: two suppliers flagged, $1.3M total estimated exposure](./docs/mock-scan.jpg)

*Screenshot from a local run in mock mode (no NewsAPI key): the Chennai flood and Hamburg port strike headlines are the built-in mock feed, and each alert shows the supplier's daily revenue at risk × the event's estimated disruption days.*

> **Status:** MVP, deployed on Vercel. Click **Initiate Scan** on the live demo to query NewsAPI for current disruption events across the supplier portfolio. If today's news happens to be quiet for those 5 cities, the dashboard shows "Global spectrum clear" — that's not a bug, that's reality. See [Limitations & roadmap](#limitations--roadmap-read-this-before-evaluating-the-demo) below for an honest accounting of what's real and what's illustrative.

---

## What it does

- **Supplier portfolio dashboard.** Tracks a configurable list of suppliers across cities and risk categories (Raw Materials, Electronics, Logistics, Mining).
- **Real-time risk scan.** Hits a Next.js API route (`/api/scan`) that queries [NewsAPI](https://newsapi.org/) for recent news per supplier city, then matches each headline to one of eight disruption events (`flood`, `earthquake`, `strike`, `protest`, `fire`, `typhoon`, `cyclone`, `tsunami`). Matching is whole-word, covers the forms headlines use (*flooding*, *quake*, *wildfires*, *walkouts*), and ignores look-alikes that aren't disruptions (*ceasefire*, *Chicago Fire* match reports, *strikes a deal*, *under fire*). The cases are unit-tested in `lib/__tests__/risk-monitor.test.ts`.
- **Financial impact model.** Every alert is scored against a two-dimensional exposure model — each supplier carries a `revenue_at_risk_daily` value, and each event type maps to estimated `disruption_days`. The product is the per-alert dollar exposure. The dashboard surfaces a **Total Estimated Exposure** KPI aggregating across all current alerts.
- **Threat intelligence panel.** Each matched headline surfaces as a CRITICAL alert with source link, supplier name, event type, disruption days, and dollar exposure. Affected suppliers shift from "SECURE" to "THREAT DETECTED" in the supplier network view.
- **Honest scan states.** Before the first scan, suppliers read *NOT SCANNED* (not "secure") and the alert panel says no scan has run. While scanning, the panel says so. In live mode, if a city's news feed can't be read, that supplier is marked *NOT CHECKED* and a banner says the results are incomplete, so a failed lookup is never shown as "no disruptions".
- **Mock mode and fallback.** Without a `NEWSAPI_KEY`, `/api/scan` returns built-in mock headlines, so the demo always works. If the API route itself fails, the dashboard shows one simulated example alert, labelled *SCAN FAILED · SIMULATED EXAMPLE*, with every other supplier left as *NOT SCANNED*.

### The cost model — deliberately simple

```
cost_estimate_usd = supplier.revenue_at_risk_daily × disruption_days_for_event
```

Real cost prediction requires the customer's supplier dependency graph, inventory turnover rates, and contracted SLAs — data only the customer's ERP has. The MVP model demonstrates the mechanism with defensible per-supplier and per-event-type estimates. The production version integrates with the customer's procurement system to replace the hardcoded values with real throughput data.

---

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router) | Single-deployment frontend + backend in one TypeScript project. Server components + API routes mean no separate Flask hosting. |
| Language | TypeScript | End-to-end type safety from the risk engine through the API response into the React component. |
| Styling | Tailwind CSS v4 | Utility-first; the dashboard is component-dense and Tailwind keeps the JSX readable. |
| Icons | lucide-react | Lightweight, tree-shakeable, consistent visual language. |
| Data source | NewsAPI (free tier) | Aggregates global news with city-level query support. Free tier covers MVP load. |
| Hosting | Vercel | Single project, single URL. Frontend static + API routes as serverless functions. |
| Secrets | Vercel env vars + local `.env.local` | `NEWSAPI_KEY` lives in Vercel for production and a gitignored `.env.local` for development. |

### Architecture decision: why everything is in one Next.js project

The original prototype was CRA + Flask, which required deploying the React build (Vercel) and the Python backend (Render/Railway) separately. Two URLs, two deployment pipelines, two cold-start budgets, CORS configuration, an extra failure mode if either service was down.

Porting to Next.js collapses all of that: one repo, one TypeScript runtime, one deployment, one URL. The `/api/scan` route is a Next.js API handler that calls the same risk-analysis logic as before — the Python `SupplyChainMonitor` class became `lib/risk-monitor.ts`. The dashboard fetches `/api/scan` (relative URL, same origin, no CORS).

The cost is losing Python in the project; the gain is a portfolio piece that reads as a single coherent system instead of a glued-together prototype.

---

## Repository layout

```
SCWatchDog/
├── app/
│   ├── api/scan/route.ts   # /api/scan endpoint (calls analyzeRisks)
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx            # Dashboard (client component)
├── lib/
│   ├── risk-monitor.ts     # Suppliers, event map, matchRiskEvent(), analyzeRisks()
│   └── __tests__/          # Vitest unit tests for matching and the cost model
├── public/                 # Static assets
├── .env.example            # Template — copy to .env.local for live mode
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
├── vitest.config.mts
├── ROADMAP.md
├── CHANGELOG.md
└── README.md
```

---

## Run locally

**Prerequisites:** Node 20.9+ (required by Next.js 16), a free [NewsAPI](https://newsapi.org/register) key (optional — mock mode kicks in if missing).

```bash
npm install
cp .env.example .env.local
# Open .env.local and paste your NewsAPI key (or leave blank for mock mode)
npm run dev
# Dev server on http://localhost:3000
npm test     # unit tests (headline matching + cost model)
npm run lint
```

Every push to `main` runs [`.github/workflows/ci.yml`](./.github/workflows/ci.yml): lint, unit tests and a production build.

Click **Initiate Scan** in the dashboard — the page calls `/api/scan`, which queries NewsAPI for each supplier's city (or returns mock data), filters by risk keywords, computes financial exposure, and returns the alerts. If a city's feed fails, that supplier is shown as *NOT CHECKED*; if the whole route fails, the dashboard shows a clearly labelled simulated example.

---

## Deploy

1. Push to GitHub.
2. Import the repo into Vercel — Next.js is detected automatically; no config needed.
3. Add `NEWSAPI_KEY` as an environment variable in the Vercel project settings (Production + Preview).
4. Deploy. Vercel gives you the URL.

No separate backend hosting. No CORS to configure. Single source of truth.

---

## Limitations & roadmap (read this before evaluating the demo)

This is an honest accounting of what the MVP is and isn't, so you can evaluate it for what it actually is.

### What's synthetic (today)

- **Supplier names and locations** are fictional (FabExp Textiles, TechChip SCM, etc.) — they don't correspond to real companies.
- **`revenue_at_risk_daily` values** ($45K–$180K range) are plausible-sounding estimates I chose, not researched from real procurement data.
- **`disruption_days_by_event`** (flood = 14, earthquake = 21, etc.) are reasonable ballpark figures, not derived from supply-chain disruption literature.

What **is** real: the math (`cost = revenue × days`), the news pipeline (live NewsAPI queries per supplier city every scan), the headline matching, and the cost-aggregation logic.

The MVP demonstrates the **mechanism**. A production version replaces the hardcoded values with real procurement-data inputs from the customer's ERP. None of those hardcoded numbers represents a defensible forecast for any specific business — they're illustrative.

### What's static (today) vs. dynamic

| Dimension | State | Notes |
|---|---|---|
| News headlines | **Dynamic** | NewsAPI live every `/api/scan` call |
| Supplier list | Static (in `lib/risk-monitor.ts`) | Edit + redeploy to change |
| Revenue values | Static | Same |
| Risk keywords | Static | Same |
| Event-severity map | Static | Same |

So the news pipeline is fully dynamic; everything else requires a code change today.

### How a real business would use this

Right now, they can't — it's a single-tenant demo. The realistic productization paths:

1. **Self-host fork.** Clone the repo, edit `lib/risk-monitor.ts` with their own suppliers + revenue values, deploy their own Vercel project.
2. **Multi-tenant SaaS.** Add user accounts (NextAuth), a database (Supabase/Postgres), and a "Manage Suppliers" UI. This is the real product roadmap if you wanted to sell it.

A near-term step toward (2): move the suppliers array out of TypeScript into a JSON file so non-coders can edit a portfolio without touching code.

### Roadmap

Planned work, ordered and tied to the user problem each item solves, lives in [ROADMAP.md](./ROADMAP.md). Shipped changes are in [CHANGELOG.md](./CHANGELOG.md).

### TL;DR for evaluators

This is a working demo of the **mechanism** — supplier portfolio, news ingestion, headline matching, financial-exposure scoring, dashboard rendering. The inputs (supplier names, revenue figures, disruption-day estimates) are placeholders. The architecture (single Next.js project on Vercel, no separate backend, resilient simulation fallback) is deliberate and production-extensible.

---

## License

MIT — see [LICENSE](./LICENSE) once added.

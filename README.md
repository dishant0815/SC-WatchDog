# SC WatchDog — Supply Chain Risk Intelligence

A web app that monitors a portfolio of suppliers for real-world disruption events (natural disasters, labor actions, transport stoppages) and surfaces actionable alerts with estimated financial impact to procurement managers.

> **Status:** MVP, deployed to Vercel. Live demo URL: _added once deployment lands._

---

## What it does

- **Supplier portfolio dashboard.** Tracks a configurable list of suppliers across cities and risk categories (Raw Materials, Electronics, Logistics, Mining).
- **Real-time risk scan.** Hits a Next.js API route (`/api/scan`) that queries [NewsAPI](https://newsapi.org/) for recent news per supplier city, then filters headlines against a risk-keyword set (`flood`, `earthquake`, `strike`, `protest`, `fire`, `typhoon`, `cyclone`, `tsunami`).
- **Financial impact model.** Every alert is scored against a two-dimensional exposure model — each supplier carries a `revenue_at_risk_daily` value, and each event type maps to estimated `disruption_days`. The product is the per-alert dollar exposure. The dashboard surfaces a **Total Estimated Exposure** KPI aggregating across all current alerts.
- **Threat intelligence panel.** Each matched headline surfaces as a CRITICAL alert with source link, supplier name, event type, disruption days, and dollar exposure. Affected suppliers shift from "SECURE" to "THREAT DETECTED" in the supplier network view.
- **Resilient fallback.** If the API route is unreachable or the NewsAPI key is missing, the dashboard automatically switches to a client-side simulation (with matching cost-model output) so the demo never breaks.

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
│   └── risk-monitor.ts     # Suppliers, event-severity map, analyzeRisks()
├── public/                 # Static assets
├── .env.example            # Template — copy to .env.local for live mode
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
└── README.md
```

---

## Run locally

**Prerequisites:** Node 18+, a free [NewsAPI](https://newsapi.org/register) key (optional — mock mode kicks in if missing).

```bash
npm install
cp .env.example .env.local
# Open .env.local and paste your NewsAPI key (or leave blank for mock mode)
npm run dev
# Dev server on http://localhost:3000
```

Click **Initiate Scan** in the dashboard — the page calls `/api/scan`, which queries NewsAPI for each supplier's city (or returns mock data), filters by risk keywords, computes financial exposure, and returns the alerts. If anything fails, a client-side simulation kicks in so the demo always works.

---

## Deploy

1. Push to GitHub.
2. Import the repo into Vercel — Next.js is detected automatically; no config needed.
3. Add `NEWSAPI_KEY` as an environment variable in the Vercel project settings (Production + Preview).
4. Deploy. Vercel gives you the URL.

No separate backend hosting. No CORS to configure. Single source of truth.

---

## License

MIT — see [LICENSE](./LICENSE) once added.

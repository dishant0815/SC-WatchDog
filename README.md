# SC WatchDog — Supply Chain Risk Intelligence

A web app that monitors a portfolio of suppliers for real-world disruption events (natural disasters, labor actions, transport stoppages) and surfaces actionable alerts to procurement managers.

> **Status:** MVP in active development. Live demo URL: _coming after Phase 3 deployment._

---

## What it does today

- **Supplier portfolio dashboard.** Tracks a configurable list of suppliers across cities and risk categories (Raw Materials, Electronics, Logistics, Mining).
- **Real-time risk scan.** Hits a Flask backend that queries [NewsAPI](https://newsapi.org/) for recent news per supplier city, then filters headlines against a risk-keyword set (`flood`, `earthquake`, `strike`, `protest`, `fire`, `typhoon`, `cyclone`, `tsunami`).
- **Financial impact model.** Every alert is scored against a two-dimensional exposure model: each supplier carries a `revenue_at_risk_daily` value (the procurement throughput that depends on them), and each event type maps to estimated `disruption_days`. The product is the per-alert dollar exposure. The dashboard surfaces a **Total Estimated Exposure** KPI aggregating across all current alerts — the headline number a procurement manager scans first.
- **Threat intelligence panel.** Each matched headline surfaces as a CRITICAL alert with source link, supplier name, event type, disruption days, and dollar exposure. Affected suppliers in the network view shift from "SECURE" to "THREAT DETECTED."
- **Resilient fallback.** If the backend is unreachable or the NewsAPI key is missing, the frontend automatically switches to a deterministic simulation mode (with matching cost-model output) so the demo never breaks.

### The cost model — why it's deliberately simple

`cost_estimate_usd = supplier.revenue_at_risk_daily × disruption_days_for_event`

Real cost prediction requires the customer's supplier dependency graph, inventory turnover rates, and contracted SLAs — data only the customer's ERP has. The MVP model demonstrates the mechanism with defensible per-supplier and per-event-type estimates. The production version integrates with the customer's procurement system to replace the hardcoded values with real throughput data.

## What's coming next

- **Phase 3: Public deployment.** Frontend on Vercel, backend on Render (or Railway). Live URL pinned in this README.

---

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 19 (Create React App) | Quickest path to a polished single-page dashboard. CRA defaults give a usable build + dev server with no config. |
| Styling | Tailwind CSS (v3, PostCSS) | Utility-first; the dashboard is component-dense and Tailwind keeps the JSX readable. |
| Icons | lucide-react | Lightweight, tree-shakeable, consistent visual language. |
| Backend | Flask + flask-cors | Tiny surface area for a single `/scan` endpoint. Easy to swap to FastAPI later if we want typed schemas. |
| Data source | NewsAPI (free tier) | Aggregates global news with city-level query support. Free tier covers MVP load. |
| Secrets | python-dotenv | Local `.env` for the API key; production env vars on the hosting platform. |

## Repository layout

```
SCWatchDog/
├── frontend/                  # React + Tailwind dashboard (CRA)
│   ├── public/
│   ├── src/
│   │   └── App.js             # Single-page dashboard component
│   ├── tailwind.config.js
│   └── package.json
├── backend/                   # Flask risk-scanner API
│   ├── server.py              # Flask app, /scan endpoint
│   ├── risk_monitor.py        # SupplyChainMonitor: supplier list + NewsAPI client + keyword filter
│   ├── requirements.txt
│   ├── .env.example           # template — copy to .env, fill in your key
│   └── .env                   # gitignored
└── .gitignore
```

---

## Run locally

**Prerequisites:** Node 18+, Python 3.10+, a free [NewsAPI](https://newsapi.org/register) key.

### Backend (terminal 1)

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Open .env and paste your NewsAPI key
python server.py
# Server runs on http://127.0.0.1:5000
```

### Frontend (terminal 2)

```bash
cd frontend
npm install
npm start
# Dev server on http://localhost:3000
```

Click **Initiate Scan** in the dashboard — the frontend calls `http://127.0.0.1:5000/scan`, the backend queries NewsAPI for each supplier's city, filters by risk keywords, and returns matched alerts.

If the backend is down, the frontend falls back to a built-in simulation so the UI still demos.

---

## Architecture notes

- **Pluggable data source.** `SupplyChainMonitor` accepts an optional `api_key`. With a key it hits NewsAPI live; without one, it returns hardcoded mock news. Same interface either way — the frontend doesn't care which mode is active.
- **CORS by default.** `flask-cors` opens the API to the local frontend during development. For production, CORS will be locked to the deployed frontend domain.
- **No database (yet).** Supplier list lives in `risk_monitor.py` as a Python literal. A production version stores this in Postgres with per-user ownership — Phase 4+ concern, not an MVP blocker.

---

## License

MIT — see [LICENSE](./LICENSE) once added.

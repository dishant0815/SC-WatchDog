// lib/risk-monitor.ts
//
// Core risk-analysis engine. Pure TypeScript — runs on the Next.js server
// inside app/api/scan/route.ts. No framework coupling, easy to unit-test.
//
// Two modes:
//   - mock_mode (no NEWSAPI_KEY) — returns hardcoded mock news so the demo
//     always works, even without a Plaid-equivalent live integration.
//   - live mode (NEWSAPI_KEY present) — queries NewsAPI per supplier city.
//
// Either mode produces the same Alert shape, so the dashboard doesn't care
// which is active.

// ============== Types ==============

export type RiskEvent =
  | "flood"
  | "earthquake"
  | "strike"
  | "protest"
  | "fire"
  | "typhoon"
  | "cyclone"
  | "tsunami";

export interface Supplier {
  id: number;
  name: string;
  city: string;
  country: string;
  category: string;
  /** Approx daily revenue throughput dependent on this supplier. Hardcoded
   * for the MVP; production version pulls from customer's procurement data. */
  revenue_at_risk_daily: number;
}

export interface Alert {
  severity: "HIGH";
  supplier: string;
  location: string;
  event: string; // uppercase risk event name
  headline: string;
  source: string;
  url: string;
  revenue_at_risk_daily: number;
  disruption_days: number;
  cost_estimate_usd: number;
}

// ============== Constants ==============

/** Disruption-days estimates per event type. Deliberately simple; production
 *  would integrate with the customer's ERP for SLA-grounded recovery windows. */
export const DISRUPTION_DAYS_BY_EVENT: Record<RiskEvent, number> = {
  flood: 14,
  earthquake: 21,
  strike: 7,
  protest: 3,
  fire: 10,
  typhoon: 12,
  cyclone: 14,
  tsunami: 21,
};

export const SUPPLIERS: Supplier[] = [
  { id: 1, name: "FabExp Textiles", city: "Chennai",     country: "India",   category: "Raw Material", revenue_at_risk_daily:  45000 },
  { id: 2, name: "TechChip SCM",    city: "Taipei",      country: "Taiwan",  category: "Electronics",  revenue_at_risk_daily: 180000 },
  { id: 3, name: "GreenLogistics",  city: "Hamburg",     country: "Germany", category: "Shipping",     revenue_at_risk_daily:  95000 },
  { id: 4, name: "PureLithium",     city: "Antofagasta", country: "Chile",   category: "Mining",       revenue_at_risk_daily: 130000 },
  { id: 5, name: "Midwest Grains",  city: "Chicago",     country: "USA",     category: "Raw Material", revenue_at_risk_daily:  35000 },
];

const RISK_KEYWORDS = Object.keys(DISRUPTION_DAYS_BY_EVENT) as RiskEvent[];

// ============== Internal: news fetching ==============

interface NewsItem {
  title: string;
  source: { name: string };
  url?: string;
}

function mockNewsForCity(city: string): NewsItem[] {
  if (city === "Chennai") {
    return [{
      title: "Heavy rains cause severe flooding in Chennai industrial zone",
      source: { name: "Local News" },
      url: "https://www.google.com/search?q=chennai+flooding+industrial",
    }];
  }
  if (city === "Hamburg" && Math.random() < 0.5) {
    return [{
      title: "Dock workers announce 24-hour strike in Hamburg port",
      source: { name: "Port News" },
      url: "https://www.google.com/search?q=hamburg+port+strike",
    }];
  }
  return [];
}

async function fetchRealNewsForCity(city: string, apiKey: string): Promise<NewsItem[]> {
  const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(city)}&apiKey=${apiKey}&sortBy=publishedAt&pageSize=20`;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      console.error(`[risk-monitor] NewsAPI ${res.status} for ${city}`);
      return [];
    }
    const data = await res.json();
    if (data?.status === "ok") return data.articles ?? [];
    return [];
  } catch (e) {
    console.error(`[risk-monitor] news fetch failed for ${city}:`, e);
    return [];
  }
}

// ============== Public: analyze ==============

export async function analyzeRisks(apiKey?: string): Promise<Alert[]> {
  const mockMode = !apiKey;
  const alerts: Alert[] = [];

  // Run all supplier-city fetches in parallel — much faster than serial.
  const perSupplier = await Promise.all(
    SUPPLIERS.map(async (supplier) => {
      const newsItems = mockMode
        ? mockNewsForCity(supplier.city)
        : await fetchRealNewsForCity(supplier.city, apiKey!);
      return { supplier, newsItems };
    })
  );

  for (const { supplier, newsItems } of perSupplier) {
    for (const news of newsItems) {
      const title = news.title.toLowerCase();
      for (const risk of RISK_KEYWORDS) {
        if (title.includes(risk)) {
          const disruption_days = DISRUPTION_DAYS_BY_EVENT[risk];
          const revenue_daily = supplier.revenue_at_risk_daily;
          alerts.push({
            severity: "HIGH",
            supplier: supplier.name,
            location: supplier.city,
            event: risk.toUpperCase(),
            headline: news.title,
            source: news.source?.name ?? "Unknown",
            url: news.url ?? "#",
            revenue_at_risk_daily: revenue_daily,
            disruption_days,
            cost_estimate_usd: revenue_daily * disruption_days,
          });
          break; // one risk match per headline is enough
        }
      }
    }
  }

  return alerts;
}

import requests
import json
import random
from datetime import datetime

class SupplyChainMonitor:
    # Disruption-days estimates per event type. Deliberately simple; production
    # would integrate with the customer's ERP for SLA-grounded recovery windows.
    DISRUPTION_DAYS_BY_EVENT = {
        "flood":      14,
        "earthquake": 21,
        "strike":      7,
        "protest":     3,
        "fire":       10,
        "typhoon":    12,
        "cyclone":    14,
        "tsunami":    21,
    }

    def __init__(self, api_key=None):
        self.api_key = api_key
        self.mock_mode = False if api_key else True

        # revenue_at_risk_daily = approx daily revenue flowing through this supplier
        # that would be disrupted if their operations halt. Hardcoded for the MVP;
        # production version pulls from the customer's procurement records.
        self.suppliers = [
            {"id": 1, "name": "FabExp Textiles",  "city": "Chennai",     "country": "India",   "category": "Raw Material",  "revenue_at_risk_daily":  45000},
            {"id": 2, "name": "TechChip SCM",     "city": "Taipei",      "country": "Taiwan",  "category": "Electronics",   "revenue_at_risk_daily": 180000},
            {"id": 3, "name": "GreenLogistics",   "city": "Hamburg",     "country": "Germany", "category": "Shipping",      "revenue_at_risk_daily":  95000},
            {"id": 4, "name": "PureLithium",      "city": "Antofagasta", "country": "Chile",   "category": "Mining",        "revenue_at_risk_daily": 130000},
            {"id": 5, "name": "Midwest Grains",   "city": "Chicago",     "country": "USA",     "category": "Raw Material",  "revenue_at_risk_daily":  35000},
        ]

        self.risk_keywords = list(self.DISRUPTION_DAYS_BY_EVENT.keys())

    def fetch_news_for_city(self, city):
        if self.mock_mode:
            print(f"   [Mock Mode] Checking simulation for {city}...")
            if city == "Chennai":
                return [{"title": "Heavy rains cause severe flooding in Chennai industrial zone", "source": {"name": "Local News"}, "url": "https://google.com/search?q=chennai+flood"}]
            elif city == "Hamburg":
                if random.choice([True, False]):
                    return [{"title": "Dock workers announce 24-hour strike in Hamburg port", "source": {"name": "Port News"}, "url": "https://google.com/search?q=hamburg+strike"}]
            return []
        
        else:
            print(f"   [Real API] Querying live news for {city}...")
            url = f"https://newsapi.org/v2/everything?q={city}&apiKey={self.api_key}&sortBy=publishedAt"
            try:
                response = requests.get(url)
                data = response.json()
                if data.get("status") == "ok":
                    return data.get("articles", [])
                return []
            except Exception as e:
                print(f"   Connection Error: {e}")
                return []

    def analyze_risks(self):
        print(f"\n--- 📡 STARTING SUPPLY CHAIN SCAN ({datetime.now().strftime('%H:%M:%S')}) ---")
        alerts = []

        for supplier in self.suppliers:
            city = supplier['city']
            news_items = self.fetch_news_for_city(city)

            for news in news_items:
                title = news['title'].lower()
                for risk in self.risk_keywords:
                    if risk in title:
                        disruption_days = self.DISRUPTION_DAYS_BY_EVENT[risk]
                        revenue_daily = supplier['revenue_at_risk_daily']
                        # Financial exposure = supplier's daily revenue × estimated
                        # operational disruption days for this event type.
                        cost_estimate_usd = revenue_daily * disruption_days

                        alert = {
                            "severity":          "HIGH",
                            "supplier":          supplier['name'],
                            "location":          city,
                            "event":             risk.upper(),
                            "headline":          news['title'],
                            "source":            news['source']['name'],
                            "url":               news.get('url', '#'),
                            "revenue_at_risk_daily": revenue_daily,
                            "disruption_days":   disruption_days,
                            "cost_estimate_usd": cost_estimate_usd,
                        }
                        alerts.append(alert)
                        break
        return alerts
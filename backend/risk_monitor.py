import requests
import json
import random
from datetime import datetime

class SupplyChainMonitor:
    def __init__(self, api_key=None):
        self.api_key = api_key
        self.mock_mode = False if api_key else True
        
        self.suppliers = [
            {"id": 1, "name": "FabExp Textiles", "city": "Chennai", "country": "India", "category": "Raw Material"},
            {"id": 2, "name": "TechChip SCM", "city": "Taipei", "country": "Taiwan", "category": "Electronics"},
            {"id": 3, "name": "GreenLogistics", "city": "Hamburg", "country": "Germany", "category": "Shipping"},
            {"id": 4, "name": "PureLithium", "city": "Antofagasta", "country": "Chile", "category": "Mining"}
        ]

        self.risk_keywords = ["flood", "earthquake", "strike", "protest", "fire", "typhoon", "cyclone", "tsunami"]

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
                        alert = {
                            "severity": "HIGH",
                            "supplier": supplier['name'],
                            "location": city,
                            "event": risk.upper(),
                            "headline": news['title'],
                            "source": news['source']['name'],
                            "url": news.get('url', '#') # CAPTURE THE URL HERE
                        }
                        alerts.append(alert)
                        break 
        return alerts
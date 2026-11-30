import { describe, expect, it } from "vitest";
import {
  analyzeRisks,
  DISRUPTION_DAYS_BY_EVENT,
  matchRiskEvent,
  scanSuppliers,
  SUPPLIERS,
} from "../risk-monitor";

describe("matchRiskEvent: real disruptions are caught", () => {
  it.each([
    ["Heavy rains cause severe flooding in Chennai industrial zone", "flood"],
    ["Flash floods hit Taipei suburbs", "flood"],
    ["Magnitude 6.1 quake rattles Taipei", "earthquake"],
    ["Dock workers announce 24-hour strike in Hamburg port", "strike"],
    ["Hamburg port workers walk out as walkouts spread", "strike"],
    ["Miners in Antofagasta continue striking over pay", "strike"],
    ["Farmers protest new export rules in Chicago", "protest"],
    ["Warehouse fire halts production in Chennai", "fire"],
    ["Wildfires near Antofagasta force road closures", "fire"],
    ["Typhoon Gaemi makes landfall near Taipei", "typhoon"],
    ["Cyclone warning issued for Chennai coast", "cyclone"],
    ["Tsunami alert lifted for northern Chile", "tsunami"],
  ])("%s → %s", (headline, expected) => {
    expect(matchRiskEvent(headline)).toBe(expected);
  });
});

describe("matchRiskEvent: look-alike headlines are ignored", () => {
  it.each([
    "Chicago Fire beat Inter Miami 2-1 at Soldier Field",
    "Ceasefire talks resume as markets steady",
    "Hamburg club fired its coach after derby loss",
    "Chicago mayor under fire over budget plan",
    "Retailer holds fire sale on winter stock",
    "Taipei chipmaker strikes deal with European automaker",
    "Minister seeks to strike a balance on trade policy",
    "Star striker signs new contract in Hamburg",
    "Cubs pitcher strikes out 11 in Chicago win",
    "Firefox update ships new privacy tools",
    "Floodlights fail during Chennai cricket match",
  ])("%s → no alert", (headline) => {
    expect(matchRiskEvent(headline)).toBeNull();
  });
});

describe("matchRiskEvent: one event per headline", () => {
  it("returns the first event in model order when several appear", () => {
    expect(matchRiskEvent("Flooding and fires disrupt Chennai port")).toBe("flood");
  });

  it("still flags a real fire alongside a team name", () => {
    expect(matchRiskEvent("Chicago Fire match postponed as warehouse fire spreads")).toBe("fire");
  });
});

describe("analyzeRisks (mock mode, no API key)", () => {
  it("prices each alert as daily revenue at risk × disruption days", async () => {
    const alerts = await analyzeRisks(undefined);
    const chennai = alerts.find((a) => a.location === "Chennai");
    expect(chennai).toBeDefined();
    const supplier = SUPPLIERS.find((s) => s.city === "Chennai")!;
    expect(chennai!.event).toBe("FLOOD");
    expect(chennai!.disruption_days).toBe(DISRUPTION_DAYS_BY_EVENT.flood);
    expect(chennai!.cost_estimate_usd).toBe(
      supplier.revenue_at_risk_daily * DISRUPTION_DAYS_BY_EVENT.flood
    );
  });

  it("only alerts on supplier cities", async () => {
    const cities = new Set(SUPPLIERS.map((s) => s.city));
    for (const a of await analyzeRisks(undefined)) {
      expect(cities.has(a.location)).toBe(true);
    }
  });
});

describe("scanSuppliers (live mode with a stubbed news feed)", () => {
  it("reports cities whose feed failed instead of treating them as clear", async () => {
    const fetchNews = async (city: string) => {
      if (city === "Taipei" || city === "Hamburg") return null; // feed error
      if (city === "Chennai") {
        return [{ title: "Flooding shuts Chennai industrial estate", source: { name: "Wire" }, url: "https://example.com/a" }];
      }
      return [];
    };
    const { alerts, unchecked_cities } = await scanSuppliers("test-key", fetchNews);
    expect(unchecked_cities).toEqual(["Taipei", "Hamburg"]);
    expect(alerts.map((a) => a.location)).toEqual(["Chennai"]);
  });

  it("returns no unchecked cities when every feed responds", async () => {
    const { unchecked_cities } = await scanSuppliers("test-key", async () => []);
    expect(unchecked_cities).toEqual([]);
  });

  it("never reports unchecked cities in mock mode", async () => {
    const { unchecked_cities } = await scanSuppliers(undefined);
    expect(unchecked_cities).toEqual([]);
  });
});

"use client";

// app/page.tsx
//
// SC WatchDog dashboard — ported from the original CRA App.js. Same JSX,
// now TypeScript + hits the Next.js API route at /api/scan instead of the
// localhost Flask backend.

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  MapPin,
  Truck,
  Anchor,
  CircuitBoard,
  ServerCrash,
  ShieldCheck,
  ExternalLink,
  User,
} from "lucide-react";
import type { Alert as RiskAlert } from "@/lib/risk-monitor";

// ============== Local types ==============

interface SupplierUI {
  id: number;
  name: string;
  city: string;
  country: string;
  type: string;
  /** pending = not scanned yet; unchecked = its news feed failed this scan. */
  status: "pending" | "ok" | "danger" | "unchecked";
}

interface AlertUI {
  id: number;
  level: "CRITICAL";
  type: string;
  message: string;
  source: string;
  url: string;
  time: string;
  supplier?: string;
  location?: string;
  cost_estimate_usd?: number;
  disruption_days?: number;
  revenue_at_risk_daily?: number;
}

interface ScanResponse {
  status: string;
  timestamp: string;
  mock_mode: boolean;
  alerts: RiskAlert[];
  /** Cities whose news feed couldn't be read (live mode only). */
  unchecked_cities?: string[];
}

// ============== Helpers ==============

/** Compact dollar formatter: $1.3M / $750K / $42K / $400. */
function formatUSD(n: number | undefined | null): string {
  if (n == null || !Number.isFinite(n)) return "—";
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${n}`;
}

const cx = (...classes: (string | false | undefined)[]) =>
  classes.filter(Boolean).join(" ");

// ============== Page ==============

export default function Page() {
  const [lastUpdated, setLastUpdated] = useState<string>("System Standby");
  const [scanning, setScanning] = useState(false);
  const [useSimulation, setUseSimulation] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [uncheckedCities, setUncheckedCities] = useState<string[]>([]);

  const [suppliers, setSuppliers] = useState<SupplierUI[]>([
    { id: 1, name: "FabExp Textiles", city: "Chennai",     country: "India",   type: "Raw Materials", status: "pending" },
    { id: 2, name: "TechChip SCM",    city: "Taipei",      country: "Taiwan",  type: "Electronics",   status: "pending" },
    { id: 3, name: "GreenLogistics",  city: "Hamburg",     country: "Germany", type: "Logistics",     status: "pending" },
    { id: 4, name: "PureLithium",     city: "Antofagasta", country: "Chile",   type: "Mining",        status: "pending" },
    { id: 5, name: "Midwest Grains",  city: "Chicago",     country: "USA",     type: "Raw Materials", status: "pending" },
  ]);

  const [alerts, setAlerts] = useState<AlertUI[]>([]);

  // ----- Scan handler -----
  const runRiskScan = async () => {
    setScanning(true);
    setAlerts([]);
    setUncheckedCities([]);
    const cleanSuppliers: SupplierUI[] = suppliers.map((s) => ({ ...s, status: "ok" }));

    try {
      // Relative URL — same Vercel project, no CORS.
      const response = await fetch("/api/scan");
      if (!response.ok) throw new Error("API not reachable");
      const data: ScanResponse = await response.json();

      const newAlerts: AlertUI[] = [];
      const unchecked = data.unchecked_cities ?? [];
      // A supplier whose feed failed was not checked; never show it as secure.
      const updatedSuppliers: SupplierUI[] = cleanSuppliers.map((s) =>
        unchecked.includes(s.city) ? { ...s, status: "unchecked" } : s
      );

      data.alerts.forEach((risk, index) => {
        newAlerts.push({
          id: index,
          level: "CRITICAL",
          type: risk.event,
          message: risk.headline,
          source: risk.source || "Global News Feed",
          url: risk.url,
          time: data.mock_mode ? "Mock Feed" : "Live Feed",
          supplier: risk.supplier,
          location: risk.location,
          cost_estimate_usd: risk.cost_estimate_usd,
          disruption_days: risk.disruption_days,
          revenue_at_risk_daily: risk.revenue_at_risk_daily,
        });

        const supplierIndex = updatedSuppliers.findIndex((s) => s.city === risk.location);
        if (supplierIndex !== -1) updatedSuppliers[supplierIndex].status = "danger";
      });

      setSuppliers(updatedSuppliers);
      setAlerts(newAlerts);
      setUncheckedCities(unchecked);
      setUseSimulation(false);
    } catch (error) {
      console.warn("API failed, using client-side simulation:", error);
      setUseSimulation(true);
      runSimulationFallback(cleanSuppliers);
    } finally {
      setLastUpdated(new Date().toLocaleTimeString());
      setHasScanned(true);
      setScanning(false);
    }
  };

  // Fallback if the /api/scan route is broken (shouldn't happen, but keeps the
  // dashboard demoable on any failure mode). The alert is labelled as
  // simulated everywhere it appears and links nowhere.
  const runSimulationFallback = (cleanSuppliers: SupplierUI[]) => {
    // Nothing was actually checked, so no supplier may read as secure.
    const newSuppliers: SupplierUI[] = cleanSuppliers.map((s) => ({ ...s, status: "pending" }));
    const newAlerts: AlertUI[] = [];
    const chennai = newSuppliers.find((s) => s.city === "Chennai");
    if (chennai) {
      chennai.status = "danger";
      const sim_revenue_daily = 45000;
      const sim_disruption_days = 14;
      newAlerts.push({
        id: 1,
        level: "CRITICAL",
        type: "FLOOD",
        message: "Heavy flooding reported in Chennai industrial corridor",
        source: "Simulated example (scan failed)",
        url: "",
        time: "Simulated",
        supplier: "FabExp Textiles",
        location: "Chennai",
        cost_estimate_usd: sim_revenue_daily * sim_disruption_days,
        disruption_days: sim_disruption_days,
        revenue_at_risk_daily: sim_revenue_daily,
      });
    }
    setSuppliers(newSuppliers);
    setAlerts(newAlerts);
  };

  // ----- Styling helpers -----
  const getStatusColor = (status: SupplierUI["status"]) =>
    status === "danger"
      ? "bg-red-50 border-red-200 text-red-700 shadow-md shadow-red-100/50"
      : "bg-white border-slate-100 text-slate-600 hover:shadow-md hover:shadow-blue-50 transition-all";

  const getIcon = (type: string) => {
    if (type === "Electronics") return <CircuitBoard className="w-5 h-5 text-indigo-500" />;
    if (type === "Logistics") return <Anchor className="w-5 h-5 text-blue-500" />;
    return <Truck className="w-5 h-5 text-slate-400" />;
  };

  // ----- Derived values -----
  const totalExposure = alerts.reduce((sum, a) => sum + (a.cost_estimate_usd || 0), 0);
  const suppliersAtRisk = suppliers.filter((s) => s.status === "danger").length;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 flex flex-col relative overflow-hidden">
      {/* Watermark */}
      <div className="fixed inset-0 pointer-events-none flex items-center justify-center opacity-[0.03] select-none z-0">
        <h1 className="text-[120px] font-black rotate-[-12deg] text-slate-900">Dishant@NYU</h1>
      </div>

      {/* Navbar */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-blue-500/30">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 tracking-tight">
              SC WatchDog
            </h1>
            <p className="text-[10px] text-indigo-500 font-bold tracking-widest uppercase">
              Risk Intelligence v1.0
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:block text-right">
            <p className="text-sm font-bold text-slate-700">Procurement Manager</p>
            <div className="flex items-center justify-end gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <p className="text-xs text-emerald-600 font-bold">SYSTEM ONLINE</p>
            </div>
          </div>
          <div className="bg-slate-100 p-2 rounded-full border border-slate-200">
            <User className="w-5 h-5 text-slate-500" />
          </div>
        </div>
      </nav>

      <main className="flex-grow p-6 md:p-10 max-w-7xl mx-auto w-full relative z-10">
        {/* Control bar */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 bg-white/60 p-5 rounded-2xl border border-white shadow-xl shadow-slate-200/50 backdrop-blur-xl">
          <div className="flex items-center gap-4 mb-4 md:mb-0">
            <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className={cx("w-2 h-2 rounded-full", scanning ? "bg-indigo-500 animate-pulse" : "bg-slate-300")} />
              <span className="text-sm font-semibold text-slate-500">
                {scanning ? "SCANNING SUPPLIER FEEDS..." : useSimulation ? "SCAN FAILED" : hasScanned ? "SCAN COMPLETE" : "READY TO SCAN"}
              </span>
            </div>
            {useSimulation && (
              <span
                className="text-xs font-bold text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 flex items-center gap-1"
                title="The scan service didn't respond, so the alert shown is a simulated example, not news."
              >
                <ServerCrash className="w-3 h-3" /> SCAN FAILED · SIMULATED EXAMPLE
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs font-semibold text-slate-400">LAST SYNC: {lastUpdated}</span>
            <button
              onClick={runRiskScan}
              disabled={scanning}
              className={cx(
                "flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-white transition-all shadow-lg active:scale-95",
                scanning
                  ? "bg-slate-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-blue-500/30"
              )}
            >
              <RefreshCw className={cx("w-4 h-4", scanning && "animate-spin")} />
              {scanning ? "Analyzing..." : "Initiate Scan"}
            </button>
          </div>
        </div>

        {uncheckedCities.length > 0 && (
          <div
            role="status"
            className="mb-8 -mt-4 flex items-start gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-sm"
          >
            <ServerCrash className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <span className="font-bold">Results incomplete.</span> The news feed for{" "}
              {uncheckedCities.join(", ")} couldn&apos;t be read, so{" "}
              {uncheckedCities.length === 1 ? "that supplier was" : "those suppliers were"} not
              checked. Exposure below excludes them.{" "}
              <button onClick={runRiskScan} disabled={scanning} className="font-bold underline disabled:opacity-50">
                Scan again
              </button>
            </div>
          </div>
        )}

        {/* Financial impact KPI row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div
            className={cx(
              "p-5 rounded-2xl border shadow-md",
              alerts.length === 0
                ? "bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-100"
                : "bg-gradient-to-br from-red-50 to-orange-50 border-red-100"
            )}
          >
            <div className={cx("text-[10px] font-bold uppercase tracking-widest", alerts.length === 0 ? "text-emerald-700" : "text-red-600")}>
              Total Estimated Exposure
            </div>
            <div className={cx("text-3xl font-black mt-1 tabular-nums", alerts.length === 0 ? "text-emerald-900" : "text-red-900")}>
              {alerts.length === 0 ? "$0" : formatUSD(totalExposure)}
            </div>
            <div className={cx("text-xs mt-1", alerts.length === 0 ? "text-emerald-600" : "text-red-500")}>
              {alerts.length > 0
                ? `Across ${alerts.length} active alert${alerts.length === 1 ? "" : "s"}`
                : hasScanned
                ? "No disruptions found in the last scan"
                : "Run a scan to estimate exposure"}
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-md">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Suppliers at Risk</div>
            <div className="text-3xl font-black text-slate-800 mt-1 tabular-nums">
              {suppliersAtRisk} <span className="text-slate-300 text-2xl">/ {suppliers.length}</span>
            </div>
            <div className="text-xs text-slate-400 mt-1">Of monitored portfolio</div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-md">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Active Alerts</div>
            <div className="text-3xl font-black text-slate-800 mt-1 tabular-nums">{alerts.length}</div>
            <div className="text-xs text-slate-400 mt-1">Critical risk events detected</div>
          </div>
        </div>

        {/* Main grid: supplier list + alert feed */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white/80 p-6 rounded-2xl border border-white shadow-xl shadow-slate-200/40 backdrop-blur-sm">
              <h2 className="text-lg font-bold mb-6 flex items-center gap-2 text-slate-800">
                <MapPin className="w-5 h-5 text-indigo-500" />
                Supplier Network
              </h2>
              <div className="space-y-3">
                {suppliers.map((s) => (
                  <div key={s.id} className={cx("p-4 rounded-xl border flex justify-between items-center", getStatusColor(s.status))}>
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">{getIcon(s.type)}</div>
                      <div>
                        <h3 className="font-bold text-slate-800">{s.name}</h3>
                        <p className="text-sm text-slate-400 flex items-center gap-1 font-medium">
                          {s.city}, {s.country}
                        </p>
                      </div>
                    </div>
                    {s.status === "danger" ? (
                      <span className="flex items-center gap-1.5 text-xs font-bold text-red-600 bg-red-50 border border-red-100 px-3 py-1.5 rounded-full animate-pulse shadow-sm">
                        <AlertTriangle className="w-3 h-3" /> THREAT DETECTED
                      </span>
                    ) : s.status === "unchecked" ? (
                      <span className="flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full shadow-sm">
                        <ServerCrash className="w-3 h-3" /> NOT CHECKED
                      </span>
                    ) : s.status === "pending" ? (
                      <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-full">
                        NOT SCANNED
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-full shadow-sm">
                        <CheckCircle className="w-3 h-3" /> SECURE
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white/80 p-6 rounded-2xl border border-white shadow-xl shadow-slate-200/40 backdrop-blur-sm h-full flex flex-col">
              <h2 className="text-lg font-bold mb-6 flex items-center gap-2 text-slate-800">
                <AlertTriangle className="w-5 h-5 text-orange-500" />
                Threat Intelligence
              </h2>

              <div className="flex-grow">
                {scanning ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 py-12 border-2 border-dashed border-indigo-100 rounded-xl bg-indigo-50/30">
                    <RefreshCw className="w-10 h-10 mb-3 text-indigo-400 animate-spin" />
                    <p className="font-semibold text-slate-500">Checking news for {suppliers.length} supplier cities…</p>
                  </div>
                ) : alerts.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-12 px-4 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                    <CheckCircle className="w-12 h-12 mb-3 opacity-20 text-indigo-500" />
                    {hasScanned ? (
                      <>
                        <p className="font-semibold text-slate-500">No disruptions found</p>
                        <p className="text-xs opacity-80">
                          {uncheckedCities.length > 0
                            ? `${suppliers.length - uncheckedCities.length} of ${suppliers.length} supplier feeds checked at ${lastUpdated}.`
                            : `All ${suppliers.length} supplier feeds checked at ${lastUpdated}.`}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold text-slate-500">No scan yet</p>
                        <p className="text-xs opacity-80">
                          Press Initiate Scan to check recent news for your {suppliers.length} suppliers.
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {alerts.map((alert, idx) => (
                      <div
                        key={idx}
                        className="p-5 bg-white border border-red-100 rounded-xl shadow-lg shadow-red-50/50 relative overflow-hidden group hover:border-red-200 transition-all"
                      >
                        <div className="absolute top-0 right-0 p-3 opacity-5">
                          <AlertTriangle className="w-20 h-20 text-red-500 transform rotate-12" />
                        </div>
                        <div className="relative z-10">
                          <div className="flex justify-between items-start mb-3">
                            <span className="text-[10px] font-bold uppercase text-red-600 bg-red-50 px-2 py-1 rounded border border-red-100">
                              {alert.type}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">{alert.time}</span>
                          </div>
                          <h4 className="font-bold text-slate-800 text-sm leading-snug mb-1">{alert.message}</h4>

                          {alert.cost_estimate_usd != null && (
                            <div className="mt-3 p-3 bg-amber-50/70 border border-amber-200 rounded-lg">
                              <div className="flex justify-between items-center">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-700">Est. Exposure</span>
                                <span className="text-[10px] font-semibold text-amber-600">
                                  {alert.disruption_days}d disruption
                                </span>
                              </div>
                              <div className="text-2xl font-black text-amber-900 mt-1 tabular-nums">
                                {formatUSD(alert.cost_estimate_usd)}
                              </div>
                              <div className="text-[11px] text-amber-700 mt-1">
                                {alert.supplier} · {formatUSD(alert.revenue_at_risk_daily)}/day at risk
                              </div>
                            </div>
                          )}

                          <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-50">
                            <span className="text-xs text-slate-400 italic">Source: {alert.source}</span>
                            {alert.url && (
                              <a
                                href={alert.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline"
                              >
                                Read Source <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto relative z-10">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="bg-indigo-600 p-1.5 rounded text-white">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className="font-bold text-slate-700">SC WatchDog</span>
              </div>
              <p className="text-sm text-slate-500 max-w-xs">
                A supply chain risk monitoring platform with built-in financial impact estimation.
              </p>
              <p className="text-xs text-slate-400 mt-4">© 2026 All Rights Reserved.</p>
            </div>

            <div className="flex flex-col md:items-end">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-2">Developed By</h3>
              <div className="flex items-center gap-3 bg-slate-50 px-4 py-3 rounded-xl border border-slate-100">
                <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold border border-indigo-200">
                  DS
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-800">Dishant Soni</p>
                  <p className="text-xs text-slate-500">MoT Student @ NYU</p>
                </div>
              </div>

              {/* Social links intentionally removed — placeholder hrefs would
                  fail accessibility lint and add no value to the demo. */}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

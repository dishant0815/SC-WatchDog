// app/api/scan/route.ts
//
// Replaces the original Flask /scan endpoint. Same response shape; the
// dashboard component (app/page.tsx) is unaware of the runtime change.

import { NextResponse } from "next/server";
import { scanSuppliers, SUPPLIERS } from "@/lib/risk-monitor";

// Disable static optimization — we always want a fresh scan per request.
export const dynamic = "force-dynamic";

export async function GET() {
  const apiKey = process.env.NEWSAPI_KEY?.trim();
  const { alerts, unchecked_cities } = await scanSuppliers(apiKey);

  return NextResponse.json({
    status: "success",
    timestamp: new Date().toISOString(),
    mock_mode: !apiKey,
    suppliers: SUPPLIERS,
    alerts,
    unchecked_cities,
  });
}

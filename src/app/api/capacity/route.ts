import { NextResponse } from "next/server";
import { getCapacitySummary, getSiteData } from "@/lib/store";

export async function GET() {
  const [capacity, { settings }] = await Promise.all([
    getCapacitySummary(),
    getSiteData(),
  ]);
  return NextResponse.json({
    registrationOpen: settings.registrationOpen,
    autoApprove: settings.autoApprove,
    capacity,
  });
}

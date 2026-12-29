import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getCapacitySummary, getSiteData, listAuditLogs, listRegistrations } from "@/lib/store";
import { getSystemMode } from "@/lib/env";
import { DELEGATE_CATEGORY_LABELS } from "@/lib/types";

export async function GET() {
  const auth = await requireAdmin();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [site, regs, capacity, auditLogs] = await Promise.all([
    getSiteData(),
    listRegistrations(),
    getCapacitySummary(),
    listAuditLogs(),
  ]);

  const total = regs.length;
  const approved = regs.filter((r) => r.status === "approved").length;
  const pending = regs.filter((r) => r.status === "pending").length;
  const rejected = regs.filter((r) => r.status === "rejected").length;
  const waitlist = regs.filter((r) => r.status === "waitlist").length;
  const checkedIn = regs.filter((r) => r.checkedIn).length;
  const morning = regs.filter(
    (r) => r.status !== "rejected" && (r.attendance.includes("morning") || r.attendance.includes("full_day"))
  ).length;
  const afternoon = regs.filter(
    (r) => r.status !== "rejected" && (r.attendance.includes("afternoon") || r.attendance.includes("full_day"))
  ).length;
  const gala = regs.filter(
    (r) => r.status !== "rejected" && r.attendance.includes("gala")
  ).length;

  // Daily registrations chart
  const byDayMap = new Map<string, number>();
  regs.forEach((r) => {
    const day = r.createdAt.slice(0, 10);
    byDayMap.set(day, (byDayMap.get(day) || 0) + 1);
  });
  const dailySeries = [...byDayMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date: date.slice(5).split("-").reverse().join("/"), count }));

  // Category breakdown
  const catMap = new Map<string, number>();
  regs.forEach((r) => {
    const label = DELEGATE_CATEGORY_LABELS[r.category]?.vi || r.category;
    catMap.set(label, (catMap.get(label) || 0) + 1);
  });
  const categoryBreakdown = [...catMap.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  return NextResponse.json({
    stats: {
      total,
      approved,
      pending,
      rejected,
      waitlist,
      checkedIn,
      morning,
      afternoon,
      gala,
    },
    capacity,
    dailySeries,
    categoryBreakdown,
    auditLogs: auditLogs.slice(0, 40),
    settings: site.settings,
    mode: getSystemMode(),
    user: auth.session,
  });
}

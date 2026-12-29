import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { exportFullBackup, restoreFullBackup } from "@/lib/store";
import type { FullStoreData } from "@/lib/types";

export async function GET() {
  const auth = await requireAdmin(["super_admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const backup = await exportFullBackup();
  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="REF2027-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  try {
    const payload = (await req.json()) as FullStoreData;
    if (!payload.settings || !Array.isArray(payload.registrations)) {
      return NextResponse.json(
        { error: "Tệp sao lưu không đúng định dạng REF2027." },
        { status: 400 }
      );
    }
    await restoreFullBackup(payload, auth.session);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Khôi phục thất bại." },
      { status: 400 }
    );
  }
}

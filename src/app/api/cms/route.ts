import { NextResponse } from "next/server";
import { canManageCms, requireAdmin } from "@/lib/auth";
import { getSiteData, saveCmsCollection, updateSettings } from "@/lib/store";
import { getSystemMode } from "@/lib/env";

export async function GET() {
  const data = await getSiteData();
  return NextResponse.json({ ...data, mode: getSystemMode() });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin(["super_admin", "organizer", "media"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!canManageCms(auth.session.role)) {
    return NextResponse.json({ error: "Không có quyền chỉnh sửa CMS." }, { status: 403 });
  }

  let body: { target?: string; data?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ." }, { status: 400 });
  }

  if (!body.target || body.data === undefined) {
    return NextResponse.json({ error: "Thiếu target hoặc data." }, { status: 400 });
  }

  try {
    if (body.target === "settings") {
      if (auth.session.role === "media") {
        return NextResponse.json(
          { error: "Nhân sự truyền thông không có quyền sửa cấu hình hệ thống." },
          { status: 403 }
        );
      }
      const updated = await updateSettings(body.data as Record<string, unknown>, auth.session);
      return NextResponse.json({ ok: true, settings: updated });
    }

    const validCollections = ["sessions", "speakers", "partners", "honors", "faqs", "media"] as const;
    if (!validCollections.includes(body.target as (typeof validCollections)[number])) {
      return NextResponse.json({ error: "Nhóm nội dung CMS không hợp lệ." }, { status: 400 });
    }

    if (!Array.isArray(body.data)) {
      return NextResponse.json({ error: "Dữ liệu phải là danh sách." }, { status: 400 });
    }

    const key = body.target as (typeof validCollections)[number];
    const saved = await saveCmsCollection(key, body.data as never, auth.session);
    return NextResponse.json({ ok: true, [key]: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu nội dung CMS." },
      { status: 500 }
    );
  }
}

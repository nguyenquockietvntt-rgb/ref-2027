import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { canManageCms, requireAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
  "video/mp4": "mp4",
};

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin", "organizer", "media"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!canManageCms(auth.session.role)) {
    return NextResponse.json({ error: "Không có quyền tải tệp lên." }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Vui lòng chọn tệp." }, { status: 400 });
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Chỉ hỗ trợ PNG, JPG, WebP, SVG, PDF hoặc MP4." },
      { status: 400 }
    );
  }

  const maxBytes = file.type === "video/mp4" ? 30 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    return NextResponse.json(
      { error: "Dung lượng tệp vượt quá giới hạn cho phép." },
      { status: 400 }
    );
  }

  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (isSupabaseConfigured()) {
    const sb = createSupabaseAdmin();
    if (sb) {
      const { error } = await sb.storage
        .from("event-assets")
        .upload(filename, buffer, { contentType: file.type, upsert: false });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      const { data } = sb.storage.from("event-assets").getPublicUrl(filename);
      return NextResponse.json({ url: data.publicUrl, storage: "supabase" });
    }
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, filename), buffer);
  return NextResponse.json({ url: `/uploads/${filename}`, storage: "local-demo" });
}

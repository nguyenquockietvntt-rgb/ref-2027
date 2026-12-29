import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { requireAdmin } from "@/lib/auth";
import { bulkImportRegistrations } from "@/lib/store";
import type { BadgeTier, DelegateCategory, RegistrationStatus } from "@/lib/types";

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin", "organizer"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Vui lòng chọn tệp Excel (.xlsx)." },
      { status: 400 }
    );
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json(
      { error: "Dung lượng tệp vượt quá giới hạn 5 MB." },
      { status: 400 }
    );
  }

  try {
    const ab = await file.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(ab);
    const ws = wb.worksheets[0];
    if (!ws) {
      return NextResponse.json({ error: "Tệp Excel không có sheet dữ liệu." }, { status: 400 });
    }

    const rows: Array<{
      fullName: string;
      academicTitle?: string;
      position?: string;
      organization: string;
      phone: string;
      email: string;
      category?: DelegateCategory;
      badgeTier?: BadgeTier;
      status?: RegistrationStatus;
    }> = [];

    ws.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // skip header
      const fullName = String(row.getCell(1).text || "").trim();
      const academicTitle = String(row.getCell(2).text || "").trim();
      const position = String(row.getCell(3).text || "").trim();
      const organization = String(row.getCell(4).text || "").trim();
      const phone = String(row.getCell(5).text || "").trim();
      const email = String(row.getCell(6).text || "").trim();
      const tierRaw = String(row.getCell(7).text || "").trim() as BadgeTier;
      const statusRaw = String(row.getCell(8).text || "").trim().toLowerCase();

      const validTiers: BadgeTier[] = ["VVIP", "VIP", "Speaker", "Guest", "Media", "Staff"];
      const badgeTier = validTiers.includes(tierRaw) ? tierRaw : "Guest";
      const status: RegistrationStatus =
        statusRaw === "approved" || statusRaw === "đã xác nhận"
          ? "approved"
          : "pending";

      if (fullName && email && phone) {
        rows.push({
          fullName,
          academicTitle,
          position,
          organization: organization || "Khách mời",
          phone,
          email,
          badgeTier,
          status,
        });
      }
    });

    const result = await bulkImportRegistrations(rows, auth.session);
    return NextResponse.json({ ok: true, ...result, totalRows: rows.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Không đọc được tệp Excel." },
      { status: 400 }
    );
  }
}

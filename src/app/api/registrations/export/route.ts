import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { requireAdmin } from "@/lib/auth";
import { listRegistrations } from "@/lib/store";
import {
  ATTENDANCE_OPTION_LABELS,
  DELEGATE_CATEGORY_LABELS,
  STATUS_LABELS,
} from "@/lib/types";
import { formatCsvCell, formatVietnamDateTime } from "@/lib/utils";

export async function GET(req: Request) {
  const auth = await requireAdmin(["super_admin", "organizer", "reception"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(req.url);
  const format = url.searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const regs = await listRegistrations();

  if (format === "csv") {
    const header = [
      "Mã đăng ký",
      "Học hàm/học vị",
      "Họ và tên",
      "Chức vụ",
      "Đơn vị",
      "SĐT",
      "Email",
      "Nhóm đại biểu",
      "Hạng thẻ",
      "Trạng thái",
      "Phiên đăng ký",
      "Đã check-in",
      "Thời gian check-in",
      "UTM Source",
      "Ngày đăng ký",
      "Ghi chú nội bộ",
    ];
    const lines = [
      header.map(formatCsvCell).join(","),
      ...regs.map((r) =>
        [
          r.registrationCode,
          r.academicTitle,
          r.fullName,
          r.position,
          r.organization,
          r.phone,
          r.email,
          DELEGATE_CATEGORY_LABELS[r.category]?.vi || r.category,
          r.badgeTier,
          STATUS_LABELS[r.status]?.vi || r.status,
          r.attendance.map((a) => ATTENDANCE_OPTION_LABELS[a]?.vi || a).join("; "),
          r.checkedIn ? "Có" : "Chưa",
          formatVietnamDateTime(r.checkedInAt),
          r.utmSource,
          formatVietnamDateTime(r.createdAt),
          r.internalNotes,
        ]
          .map(formatCsvCell)
          .join(",")
      ),
    ];
    const csv = "\uFEFF" + lines.join("\r\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="REF2027-dai-bieu.csv"',
      },
    });
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "Record Economic Forum 2027";
  wb.created = new Date();
  const ws = wb.addWorksheet("Danh sách đại biểu");

  ws.columns = [
    { header: "Mã đăng ký", key: "code", width: 18 },
    { header: "Học hàm/học vị", key: "title", width: 14 },
    { header: "Họ và tên", key: "name", width: 26 },
    { header: "Chức vụ", key: "pos", width: 24 },
    { header: "Đơn vị", key: "org", width: 32 },
    { header: "SĐT", key: "phone", width: 16 },
    { header: "Email", key: "email", width: 28 },
    { header: "Tỉnh/TP", key: "province", width: 18 },
    { header: "Nhóm đại biểu", key: "cat", width: 22 },
    { header: "Hạng thẻ", key: "tier", width: 12 },
    { header: "Trạng thái", key: "status", width: 16 },
    { header: "Phiên đăng ký", key: "att", width: 42 },
    { header: "Đã check-in", key: "checkin", width: 14 },
    { header: "Giờ check-in", key: "checkinAt", width: 20 },
    { header: "UTM Source", key: "utm", width: 14 },
    { header: "Ngày đăng ký", key: "createdAt", width: 20 },
    { header: "Ghi chú nội bộ", key: "notes", width: 30 },
  ];

  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF002B63" },
  };
  ws.getRow(1).alignment = { vertical: "middle", horizontal: "left" };
  ws.getRow(1).height = 24;

  regs.forEach((r) => {
    ws.addRow({
      code: r.registrationCode,
      title: r.academicTitle,
      name: r.fullName,
      pos: r.position,
      org: r.organization,
      phone: r.phone,
      email: r.email,
      province: r.province,
      cat: DELEGATE_CATEGORY_LABELS[r.category]?.vi || r.category,
      tier: r.badgeTier,
      status: STATUS_LABELS[r.status]?.vi || r.status,
      att: r.attendance.map((a) => ATTENDANCE_OPTION_LABELS[a]?.vi || a).join("; "),
      checkin: r.checkedIn ? "Đã check-in" : "Chưa",
      checkinAt: formatVietnamDateTime(r.checkedInAt),
      utm: r.utmSource,
      createdAt: formatVietnamDateTime(r.createdAt),
      notes: r.internalNotes,
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="REF2027-dai-bieu.xlsx"',
    },
  });
}

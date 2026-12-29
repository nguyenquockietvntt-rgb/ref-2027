import { NextResponse } from "next/server";
import { canCheckIn, requireAdmin } from "@/lib/auth";
import { performCheckIn } from "@/lib/store";
import { checkinSchema } from "@/lib/validations";

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin", "organizer", "reception", "checkin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!canCheckIn(auth.session.role)) {
    return NextResponse.json({ error: "Không có quyền check-in." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const parsed = checkinSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.token && !parsed.data.query)) {
    return NextResponse.json(
      { error: "Vui lòng quét mã QR hoặc nhập mã đăng ký / số điện thoại." },
      { status: 400 }
    );
  }

  const res = await performCheckIn(parsed.data, auth.session);
  const reg = res.registration;

  return NextResponse.json({
    result: res.result,
    message: res.message,
    delegate: reg
      ? {
          id: reg.id,
          registrationCode: reg.registrationCode,
          fullName: reg.fullName,
          academicTitle: reg.academicTitle,
          position: reg.position,
          organization: reg.organization,
          category: reg.category,
          badgeTier: reg.badgeTier,
          attendance: reg.attendance,
          status: reg.status,
          checkedIn: reg.checkedIn,
          checkedInAt: reg.checkedInAt,
          checkedInBy: reg.checkedInBy,
          qrToken: reg.qrToken,
        }
      : null,
  });
}

import { NextResponse } from "next/server";
import { lookupSchema } from "@/lib/validations";
import { checkRateLimit, getRequestIp } from "@/lib/rate-limit";
import { findRegistrationByCodeAndEmail } from "@/lib/store";

export async function POST(req: Request) {
  const ip = getRequestIp(req);
  const rl = checkRateLimit(`lookup:${ip}`, 20, 60_000 * 5);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Quá nhiều lượt tra cứu. Vui lòng thử lại sau ${rl.retryAfterSec} giây.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const parsed = lookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Vui lòng nhập đủ mã và email." },
      { status: 400 }
    );
  }

  const reg = await findRegistrationByCodeAndEmail(
    parsed.data.code,
    parsed.data.email
  );
  if (!reg) {
    return NextResponse.json(
      { error: "Không tìm thấy hồ sơ khớp với mã đăng ký và email này." },
      { status: 404 }
    );
  }

  // Safe public projection (no internalNotes)
  return NextResponse.json({
    registration: {
      registrationCode: reg.registrationCode,
      fullName: reg.fullName,
      academicTitle: reg.academicTitle,
      position: reg.position,
      organization: reg.organization,
      category: reg.category,
      attendance: reg.attendance,
      status: reg.status,
      badgeTier: reg.badgeTier,
      checkedIn: reg.checkedIn,
      checkedInAt: reg.checkedInAt,
      createdAt: reg.createdAt,
      qrToken: reg.status === "approved" ? reg.qrToken : null,
      emailSentPending: reg.emailSentPending,
      emailSentApproved: reg.emailSentApproved,
    },
  });
}

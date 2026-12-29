import { NextResponse } from "next/server";
import { registrationCreateSchema } from "@/lib/validations";
import { checkRateLimit, getRequestIp } from "@/lib/rate-limit";
import { createRegistration, getSiteData, listRegistrations, updateRegistration } from "@/lib/store";
import { sendRegistrationEmail } from "@/lib/email";
import { getSystemMode } from "@/lib/env";
import { canManageRegistrations, requireAdmin } from "@/lib/auth";

export async function GET() {
  const auth = await requireAdmin();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (
    !canManageRegistrations(auth.session.role) &&
    auth.session.role !== "checkin" &&
    auth.session.role !== "media"
  ) {
    return NextResponse.json({ error: "Không có quyền truy cập." }, { status: 403 });
  }
  const regs = await listRegistrations();
  return NextResponse.json({ registrations: regs, mode: getSystemMode() });
}

export async function POST(req: Request) {
  const ip = getRequestIp(req);
  const rl = checkRateLimit(`reg:${ip}`, 12, 60_000 * 5);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${rl.retryAfterSec} giây.`,
      },
      { status: 429 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  const parsed = registrationCreateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Thông tin đăng ký chưa hợp lệ.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  // Honeypot anti-spam check
  if (parsed.data.websiteTrap) {
    return NextResponse.json({ error: "Yêu cầu bị từ chối." }, { status: 400 });
  }

  const created = await createRegistration(parsed.data);
  if (!created.ok) {
    return NextResponse.json({ error: created.error }, { status: created.status });
  }

  const { settings } = await getSiteData();
  const mode = getSystemMode();
  const emailKind = created.registration.status === "approved" ? "approved" : "pending";
  const emailRes = await sendRegistrationEmail(
    emailKind,
    created.registration,
    settings
  );

  // Record truthful email delivery state on registration
  if (emailRes.sent || emailRes.reason) {
    await updateRegistration(
      created.registration.id,
      {
        emailSentPending: emailKind === "pending" ? emailRes.sent : created.registration.emailSentPending,
        emailSentApproved: emailKind === "approved" ? emailRes.sent : created.registration.emailSentApproved,
        emailLastError: emailRes.sent ? null : emailRes.reason || null,
      },
      {
        id: "system",
        email: "system@ref2027.local",
        name: "Hệ thống",
        role: "super_admin",
        mode: mode.database === "supabase" ? "supabase" : "demo",
      }
    );
  }

  return NextResponse.json(
    {
      registration: {
        id: created.registration.id,
        registrationCode: created.registration.registrationCode,
        fullName: created.registration.fullName,
        email: created.registration.email,
        organization: created.registration.organization,
        status: created.registration.status,
        attendance: created.registration.attendance,
        badgeTier: created.registration.badgeTier,
        qrToken:
          created.registration.status === "approved"
            ? created.registration.qrToken
            : null,
        createdAt: created.registration.createdAt,
      },
      waitlisted: created.waitlisted,
      emailResult: emailRes,
      mode,
    },
    { status: 201 }
  );
}

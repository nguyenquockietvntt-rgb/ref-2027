import { NextResponse } from "next/server";
import { canManageRegistrations, requireAdmin } from "@/lib/auth";
import { deleteRegistration, getSiteData, listRegistrations, updateRegistration } from "@/lib/store";
import { registrationUpdateSchema } from "@/lib/validations";
import { sendRegistrationEmail } from "@/lib/email";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(["super_admin", "organizer", "reception"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!canManageRegistrations(auth.session.role)) {
    return NextResponse.json({ error: "Không có quyền cập nhật." }, { status: 403 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ." }, { status: 400 });
  }

  const raw = body as Record<string, unknown>;
  const resendEmail = raw.resendEmail === true;
  const parsed = registrationUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
      { status: 400 }
    );
  }

  const existing = (await listRegistrations()).find((r) => r.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ đại biểu." }, { status: 404 });
  }

  let updated = await updateRegistration(id, parsed.data, auth.session);
  if (!updated) {
    return NextResponse.json({ error: "Không cập nhật được hồ sơ." }, { status: 500 });
  }

  let emailResult = null;
  if (
    resendEmail ||
    (parsed.data.status === "approved" && existing.status !== "approved")
  ) {
    const { settings } = await getSiteData();
    const kind = updated.status === "approved" ? "approved" : "pending";
    emailResult = await sendRegistrationEmail(kind, updated, settings);
    updated =
      (await updateRegistration(
        id,
        {
          emailSentApproved:
            kind === "approved"
              ? emailResult.sent || updated.emailSentApproved
              : updated.emailSentApproved,
          emailSentPending:
            kind === "pending"
              ? emailResult.sent || updated.emailSentPending
              : updated.emailSentPending,
          emailLastError: emailResult.sent ? null : emailResult.reason || null,
        },
        auth.session
      )) || updated;
  }

  return NextResponse.json({ registration: updated, emailResult });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(["super_admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await context.params;
  const ok = await deleteRegistration(id, auth.session);
  if (!ok) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ để xóa." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

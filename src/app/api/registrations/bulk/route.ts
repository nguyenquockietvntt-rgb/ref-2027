import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getSiteData, listRegistrations, updateRegistration } from "@/lib/store";
import { sendRegistrationEmail } from "@/lib/email";
import type { BadgeTier, RegistrationStatus } from "@/lib/types";

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin", "organizer", "reception"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: {
    ids?: string[];
    action?: "approve" | "reject" | "waitlist" | "pending" | "tier" | "resend";
    badgeTier?: BadgeTier;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ." }, { status: 400 });
  }

  const ids = Array.isArray(body.ids) ? body.ids : [];
  if (!ids.length || !body.action) {
    return NextResponse.json(
      { error: "Vui lòng chọn ít nhất một đại biểu và hành động." },
      { status: 400 }
    );
  }

  const { settings } = await getSiteData();
  const all = await listRegistrations();
  let updatedCount = 0;
  let emailSentCount = 0;
  let emailUnconfiguredCount = 0;

  for (const id of ids) {
    const reg = all.find((r) => r.id === id);
    if (!reg) continue;

    if (body.action === "tier" && body.badgeTier) {
      await updateRegistration(id, { badgeTier: body.badgeTier }, auth.session);
      updatedCount++;
      continue;
    }

    if (body.action === "resend") {
      const kind = reg.status === "approved" ? "approved" : "pending";
      const er = await sendRegistrationEmail(kind, reg, settings);
      await updateRegistration(
        id,
        {
          emailLastError: er.sent ? null : er.reason || null,
          emailSentApproved: kind === "approved" && er.sent ? true : reg.emailSentApproved,
        },
        auth.session
      );
      if (er.sent) emailSentCount++;
      else emailUnconfiguredCount++;
      updatedCount++;
      continue;
    }

    const statusMap: Record<string, RegistrationStatus> = {
      approve: "approved",
      reject: "rejected",
      waitlist: "waitlist",
      pending: "pending",
    };
    const nextStatus = statusMap[body.action];
    if (!nextStatus) continue;

    const updated = await updateRegistration(id, { status: nextStatus }, auth.session);
    updatedCount++;
    if (updated && nextStatus === "approved") {
      const er = await sendRegistrationEmail("approved", updated, settings);
      if (er.sent) emailSentCount++;
      else emailUnconfiguredCount++;
    }
  }

  return NextResponse.json({
    ok: true,
    updatedCount,
    emailSentCount,
    emailUnconfiguredCount,
  });
}

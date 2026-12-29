import { Resend } from "resend";
import { EventSettings, Registration } from "./types";
import { getSiteUrl, isResendConfigured } from "./env";

export interface EmailSendResult {
  sent: boolean;
  provider: "resend" | "none";
  reason?: string;
}

/**
 * Gửi email xác nhận tiếp nhận hoặc xác nhận tham dự kèm liên kết Vé điện tử QR.
 * Tuyệt đối KHÔNG giả lập gửi thành công khi chưa cấu hình RESEND_API_KEY + EMAIL_FROM.
 */
export async function sendRegistrationEmail(
  kind: "pending" | "approved",
  reg: Registration,
  settings: EventSettings
): Promise<EmailSendResult> {
  if (!isResendConfigured()) {
    return {
      sent: false,
      provider: "none",
      reason:
        "Dịch vụ email chưa được cấu hình (thiếu RESEND_API_KEY hoặc EMAIL_FROM). Không giả lập gửi email.",
    };
  }

  const resend = new Resend(process.env.RESEND_API_KEY!);
  const from = process.env.EMAIL_FROM!;
  const replyTo = process.env.EMAIL_REPLY_TO || settings.email || undefined;
  const siteUrl = getSiteUrl();

  const subjectTemplate =
    kind === "pending"
      ? settings.emailSubjectPending
      : settings.emailSubjectApproved;
  const subject = subjectTemplate.replace(/\{\{code\}\}/g, reg.registrationCode);

  const lookupUrl = `${siteUrl}/tra-cuu?code=${encodeURIComponent(
    reg.registrationCode
  )}&email=${encodeURIComponent(reg.email)}`;
  const ticketUrl = `${siteUrl}/ve/${encodeURIComponent(reg.qrToken)}`;
  const venueDisplay = settings.venueName
    ? `${settings.venueName}${settings.venueAddress ? " — " + settings.venueAddress : ""}`
    : `${settings.cityVi} (địa điểm cụ thể sẽ cập nhật)`;

  const html =
    kind === "pending"
      ? `
      <div style="font-family: 'Be Vietnam Pro', Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0A203D;">
        <div style="background: #002B63; color: #fff; padding: 24px 28px; border-radius: 14px 14px 0 0;">
          <p style="margin:0; font-size:12px; letter-spacing:2px; color:#8ECBFF;">RECORD ECONOMIC FORUM 2027</p>
          <h1 style="margin:8px 0 0; font-size:20px;">Đã tiếp nhận đăng ký tham dự</h1>
        </div>
        <div style="border:1px solid #D9E5F1; border-top:none; padding:24px 28px; border-radius:0 0 14px 14px;">
          <p>Kính chào <strong>${escapeHtml(reg.fullName)}</strong>,</p>
          <p>Ban tổ chức đã tiếp nhận thông tin đăng ký tham dự <strong>${escapeHtml(settings.eventTitleVi)}</strong>.</p>
          <div style="background:#F3F8FC; padding:14px 18px; border-radius:10px; margin:16px 0;">
            <p style="margin:0;"><strong>Mã đăng ký:</strong> ${escapeHtml(reg.registrationCode)}</p>
            <p style="margin:6px 0 0;"><strong>Trạng thái:</strong> ${reg.status === "waitlist" ? "Danh sách chờ" : "Chờ Ban tổ chức phê duyệt"}</p>
            <p style="margin:6px 0 0;"><strong>Thời gian:</strong> ${settings.startTime} – ${settings.endTime}, ngày ${settings.eventDate}</p>
            <p style="margin:6px 0 0;"><strong>Địa điểm:</strong> ${escapeHtml(venueDisplay)}</p>
          </div>
          <p>Bạn có thể tra cứu trạng thái hồ sơ tại: <a href="${lookupUrl}">${lookupUrl}</a></p>
          <p style="font-size:12px; color:#4B5E76; margin-top:24px;">${escapeHtml(settings.emailFooterNote)}</p>
        </div>
      </div>`
      : `
      <div style="font-family: 'Be Vietnam Pro', Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0A203D;">
        <div style="background: #002B63; color: #fff; padding: 24px 28px; border-radius: 14px 14px 0 0;">
          <p style="margin:0; font-size:12px; letter-spacing:2px; color:#C99A42;">XÁC NHẬN THAM DỰ · CONFIRMED</p>
          <h1 style="margin:8px 0 0; font-size:20px;">Vé điện tử QR Code của bạn đã sẵn sàng</h1>
        </div>
        <div style="border:1px solid #D9E5F1; border-top:none; padding:24px 28px; border-radius:0 0 14px 14px;">
          <p>Kính chào <strong>${escapeHtml(reg.fullName)}</strong>,</p>
          <p>Ban tổ chức trân trọng xác nhận đăng ký tham dự <strong>${escapeHtml(settings.eventTitleVi)}</strong> của Quý đại biểu đã được phê duyệt.</p>
          <div style="background:#F3F8FC; padding:14px 18px; border-radius:10px; margin:16px 0;">
            <p style="margin:0;"><strong>Mã đăng ký:</strong> ${escapeHtml(reg.registrationCode)}</p>
            <p style="margin:6px 0 0;"><strong>Hạng thẻ:</strong> ${escapeHtml(reg.badgeTier)}</p>
            <p style="margin:6px 0 0;"><strong>Thời gian:</strong> ${settings.startTime} – ${settings.endTime}, ngày ${settings.eventDate}</p>
            <p style="margin:6px 0 0;"><strong>Địa điểm:</strong> ${escapeHtml(venueDisplay)}</p>
          </div>
          <p style="margin:20px 0;">
            <a href="${ticketUrl}" style="background:#004A98; color:#fff; padding:12px 22px; text-decoration:none; border-radius:999px; display:inline-block; font-weight:600;">Mở Vé điện tử QR Code</a>
          </p>
          <p style="font-size:12px; color:#4B5E76; margin-top:24px;">${escapeHtml(settings.emailFooterNote)}</p>
        </div>
      </div>`;

  try {
    const res = await resend.emails.send({
      from,
      to: reg.email,
      replyTo,
      subject,
      html,
    });
    if (res.error) {
      return {
        sent: false,
        provider: "resend",
        reason: res.error.message || "Resend trả về lỗi khi gửi email.",
      };
    }
    return { sent: true, provider: "resend" };
  } catch (err) {
    return {
      sent: false,
      provider: "resend",
      reason: err instanceof Error ? err.message : "Lỗi kết nối dịch vụ email.",
    };
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

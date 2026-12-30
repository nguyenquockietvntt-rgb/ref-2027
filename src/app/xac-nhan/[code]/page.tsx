"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  MailWarning,
  QrCode,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { STATUS_LABELS, type RegistrationStatus } from "@/lib/types";

interface ConfirmPayload {
  registration: {
    registrationCode: string;
    fullName: string;
    email: string;
    organization: string;
    status: RegistrationStatus;
    qrToken: string | null;
  };
  waitlisted?: boolean;
  emailResult?: { sent: boolean; provider: string; reason?: string };
}

export default function ConfirmationPage() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params?.code || "");
  const [data, setData] = useState<ConfirmPayload | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = sessionStorage.getItem(`ref2027_confirm_${code}`);
        if (raw) setData(JSON.parse(raw));
      } catch {}
    });
    return () => {
      active = false;
    };
  }, [code]);

  const status = data?.registration.status || "pending";
  const emailSent = data?.emailResult?.sent === true;

  return (
    <div className="min-h-screen bg-[#F3F8FC] px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-xl rounded-[24px] border border-[#D9E5F1] bg-white p-8 shadow-[0_20px_50px_rgba(0,43,99,0.08)] sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#00865E]/12 text-[#00865E]">
          {status === "waitlist" ? (
            <Clock className="h-8 w-8 text-[#C99A42]" />
          ) : (
            <CheckCircle2 className="h-8 w-8" />
          )}
        </div>

        <div className="mt-5 text-center">
          <Badge variant={status === "approved" ? "green" : status === "waitlist" ? "amber" : "blue"}>
            {STATUS_LABELS[status]?.vi || "Chờ xác nhận"}
          </Badge>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-[#002B63] sm:text-3xl">
            {status === "waitlist"
              ? "Hồ sơ đã vào Danh sách chờ"
              : status === "approved"
              ? "Đăng ký đã được xác nhận!"
              : "Đã tiếp nhận đăng ký tham dự"}
          </h1>
          <p className="mt-2 text-sm text-[#4B5E76]">
            {data
              ? `Cảm ơn ${data.registration.fullName} (${data.registration.organization}) đã đăng ký tham dự Diễn đàn Kinh tế Kỷ lục 2027.`
              : "Hồ sơ đăng ký của bạn đã được hệ thống tiếp nhận."}
          </p>
        </div>

        <div className="mt-7 rounded-2xl border border-[#D9E5F1] bg-[#F3F8FC] p-5 text-center">
          <p className="text-[11px] font-bold tracking-[0.18em] text-[#4B5E76] uppercase">
            Mã đăng ký duy nhất
          </p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold tracking-wider text-[#002B63] tabular-nums sm:text-3xl">
            {code}
          </p>
          <p className="mt-2 text-xs text-[#4B5E76]">
            Vui lòng lưu lại mã này để tra cứu trạng thái phê duyệt và nhận vé điện tử QR.
          </p>
        </div>

        {/* Honest Email Delivery Notice */}
        <div
          className={`mt-5 flex items-start gap-3 rounded-xl border p-4 text-xs leading-relaxed ${
            emailSent
              ? "border-[#00865E]/25 bg-[#EEF8F4] text-[#006B4B]"
              : "border-[#C99A42]/35 bg-[#FFFAEB] text-[#7B560E]"
          }`}
        >
          {emailSent ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <MailWarning className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div>
            {emailSent ? (
              <p>
                Hệ thống đã gửi email thông báo tới{" "}
                <strong>{data?.registration.email}</strong>.
              </p>
            ) : (
              <p>
                <strong>Lưu ý về email:</strong> Hệ thống hiện chưa cấu hình dịch vụ gửi email tự động (<code>RESEND_API_KEY</code>) nên <strong>chưa gửi email</strong>. Bạn vẫn có thể tra cứu trực tiếp bằng mã đăng ký <strong>{code}</strong> và email đã đăng ký.
              </p>
            )}
          </div>
        </div>

        {status !== "approved" && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[#F3F8FC] p-3.5 text-xs text-[#4B5E76]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#0077CE]" />
            <span>
              Vé điện tử QR Code chỉ được phát hành sau khi Ban tổ chức phê duyệt hồ sơ trong trang Quản trị (<code>/admin</code>).
            </span>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {data?.registration.qrToken && status === "approved" && (
            <Link
              href={`/ve/${encodeURIComponent(data.registration.qrToken)}`}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#00865E] px-5 text-xs font-bold text-white uppercase hover:bg-[#006B4B]"
            >
              <QrCode className="h-4 w-4" />
              Mở Vé điện tử QR
            </Link>
          )}
          <Link
            href={`/tra-cuu?code=${encodeURIComponent(code)}${
              data?.registration.email
                ? `&email=${encodeURIComponent(data.registration.email)}`
                : ""
            }`}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#002B63] px-5 text-xs font-bold text-white uppercase hover:bg-[#004A98]"
          >
            <Search className="h-4 w-4" />
            Tra cứu trạng thái
          </Link>
          <Link
            href="/"
            className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full border border-[#D9E5F1] px-5 text-xs font-bold text-[#002B63] hover:bg-[#F3F8FC]"
          >
            Trang chủ
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

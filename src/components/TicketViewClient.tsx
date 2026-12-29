"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  MapPin,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { Badge, Button } from "./ui/primitives";
import {
  buildGoogleCalendarUrl,
  buildOutlookCalendarUrl,
  downloadIcsFile,
} from "@/lib/calendar";
import {
  ATTENDANCE_OPTION_LABELS,
  DELEGATE_CATEGORY_LABELS,
  type EventSettings,
  type Registration,
} from "@/lib/types";
import { formatVietnamDate, formatVietnamDateTime } from "@/lib/utils";

export function TicketViewClient({
  registration,
  settings,
  qrDataUrl,
}: {
  registration: Registration;
  settings: EventSettings;
  qrDataUrl: string;
}) {
  return (
    <div className="min-h-screen bg-[#F3F8FC] px-4 py-10 sm:px-6 print:bg-white print:p-0">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004A98] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Trang chủ
          </Link>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer className="h-4 w-4" />
              In / Tải PDF vé
            </Button>
          </div>
        </div>

        {/* E-Ticket Card */}
        <article className="overflow-hidden rounded-[24px] border border-[#CBD9E7] bg-white shadow-[0_24px_60px_rgba(0,43,99,0.12)] print:shadow-none print:border-[#002B63]">
          {/* Header Banner */}
          <div className="bg-bronze-drum px-7 py-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <BrandLogo logoUrl={settings.logoUrl} dark />
              <span className="rounded-full border border-[#E7CB8F]/50 bg-[#C99A42]/20 px-3.5 py-1 text-xs font-extrabold tracking-widest text-[#E7CB8F] uppercase">
                {registration.badgeTier}
              </span>
            </div>
            <p className="mt-5 text-[11px] font-bold tracking-[0.2em] text-[#00C8F0] uppercase">
              VÉ ĐIỆN TỬ THAM DỰ · E-TICKET
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold uppercase leading-snug">
              {settings.themeVi}
            </h1>
          </div>

          {/* Body */}
          <div className="grid gap-8 p-7 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-7 space-y-4">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-[#4B5E76] uppercase">
                  Đại biểu
                </p>
                <p className="mt-0.5 font-display text-2xl font-extrabold text-[#002B63]">
                  {[registration.academicTitle, registration.fullName]
                    .filter(Boolean)
                    .join(" ")}
                </p>
                <p className="text-sm font-medium text-[#354B66]">
                  {registration.position ? `${registration.position} · ` : ""}
                  {registration.organization}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="navy">
                  {DELEGATE_CATEGORY_LABELS[registration.category]?.vi}
                </Badge>
                {registration.checkedIn ? (
                  <Badge variant="green">
                    <CheckCircle2 className="h-3 w-3" />
                    Đã check-in
                  </Badge>
                ) : (
                  <Badge variant="green">Đã xác nhận</Badge>
                )}
              </div>

              <div className="space-y-2 border-t border-[#EEF3F8] pt-4 text-xs text-[#354B66]">
                <p className="flex items-center gap-2 tabular-nums">
                  <Calendar className="h-4 w-4 text-[#0077CE]" />
                  <strong>{formatVietnamDate(settings.eventDate)}</strong>
                </p>
                <p className="flex items-center gap-2 tabular-nums">
                  <Clock className="h-4 w-4 text-[#00865E]" />
                  {settings.startTime} – {settings.endTime} (Check-in: 08:00 – 09:00)
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C99A42]" />
                  <span>
                    {settings.venueName
                      ? `${settings.venueName}${
                          settings.venueAddress ? " — " + settings.venueAddress : ""
                        }`
                      : `${settings.cityVi} (địa điểm cụ thể sẽ cập nhật)`}
                  </span>
                </p>
              </div>

              <div className="pt-1">
                <p className="text-[11px] font-bold text-[#4B5E76] uppercase">
                  Phiên đăng ký
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {registration.attendance.map((k) => (
                    <span
                      key={k}
                      className="rounded-md bg-[#F3F8FC] px-2 py-0.5 text-[11px] font-semibold text-[#004A98]"
                    >
                      {ATTENDANCE_OPTION_LABELS[k]?.vi || k}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* QR Area (opaque token ONLY — no PII embedded inside QR) */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#D9E5F1] bg-[#F3F8FC] p-5 text-center sm:col-span-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt="Mã QR Check-in điện tử"
                className="h-44 w-44 rounded-xl bg-white p-2 shadow-xs"
              />
              <p className="mt-3 font-mono text-sm font-extrabold text-[#002B63] tabular-nums">
                {registration.registrationCode}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-[10.5px] text-[#4B5E76]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#00865E]" />
                QR bảo mật (không chứa PII)
              </p>
              {registration.checkedIn && registration.checkedInAt && (
                <p className="mt-2 text-[11px] font-bold text-[#00865E]">
                  Check-in lúc: {formatVietnamDateTime(registration.checkedInAt)}
                </p>
              )}
            </div>
          </div>

          {/* Instructions footer */}
          <div className="border-t border-dashed border-[#CBD9E7] bg-[#F9FBFD] px-7 py-4 text-xs text-[#4B5E76]">
            <p className="font-bold text-[#002B63]">Hướng dẫn check-in:</p>
            <p className="mt-1">
              Xuất trình mã QR trên màn hình điện thoại hoặc bản in tại bàn lễ tân (08:00 – 09:00). Mỗi mã QR chỉ sử dụng một lần để ngăn check-in trùng lặp.
            </p>
            {settings.parkingGuide && (
              <p className="mt-1">
                <strong>Gửi xe:</strong> {settings.parkingGuide}
              </p>
            )}
          </div>
        </article>

        {/* Calendar Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 no-print">
          <a
            href={buildGoogleCalendarUrl(settings)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white border border-[#D9E5F1] px-4 text-xs font-bold text-[#002B63] hover:bg-[#F3F8FC]"
          >
            <CalendarPlus className="h-3.5 w-3.5 text-[#0077CE]" />
            Google Calendar
          </a>
          <a
            href={buildOutlookCalendarUrl(settings)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white border border-[#D9E5F1] px-4 text-xs font-bold text-[#002B63] hover:bg-[#F3F8FC]"
          >
            <CalendarPlus className="h-3.5 w-3.5 text-[#004A98]" />
            Outlook Calendar
          </a>
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadIcsFile(settings)}
          >
            Apple / .ICS
          </Button>
        </div>
      </div>
    </div>
  );
}

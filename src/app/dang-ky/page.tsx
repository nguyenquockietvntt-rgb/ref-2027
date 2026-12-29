import Link from "next/link";
import { ArrowLeft, Calendar, Clock, MapPin } from "lucide-react";
import { getSiteData } from "@/lib/store";
import { getSystemMode } from "@/lib/env";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RegistrationWizard } from "@/components/RegistrationWizard";
import { formatVietnamDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Đăng ký tham dự",
  description:
    "Đăng ký tham dự Diễn đàn Kinh tế Kỷ lục 2027 (3 bước) — Nhận mã hồ sơ và vé điện tử QR sau khi phê duyệt.",
};

export default async function RegisterPage() {
  const { settings } = await getSiteData();
  const mode = getSystemMode();

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#0A203D]">
      <SiteHeader logoUrl={settings.logoUrl} locale="vi" />
      <main className="mx-auto max-w-[1040px] px-4 pt-28 pb-20 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004A98] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại trang chủ
        </Link>

        <div className="mt-5 mb-8">
          <p className="text-xs font-extrabold tracking-[0.2em] text-[#0077CE] uppercase">
            {settings.eventTitleVi}
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#002B63] sm:text-4xl">
            Đăng ký tham dự Diễn đàn 2027
          </h1>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-[#354B66]">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Calendar className="h-4 w-4 text-[#0077CE]" />
              {formatVietnamDate(settings.eventDate)}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="h-4 w-4 text-[#00865E]" />
              {settings.startTime} – {settings.endTime}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#C99A42]" />
              {settings.venueName || settings.cityVi}
            </span>
          </div>

          {mode.database === "demo-file" && (
            <div className="mt-5 rounded-xl border border-[#C99A42]/35 bg-[#FFFAEB] px-4 py-3 text-xs text-[#7B560E]">
              <strong>Chế độ Demo cục bộ:</strong> Hồ sơ đăng ký được lưu thật trên tệp cơ sở dữ liệu cục bộ.{" "}
              {mode.email === "unconfigured"
                ? "Dịch vụ email (Resend/SMTP) chưa cấu hình nên hệ thống sẽ thông báo trung thực thay vì giả lập đã gửi email."
                : "Dịch vụ email đã sẵn sàng."}
            </div>
          )}
        </div>

        <RegistrationWizard
          locale="vi"
          registrationOpen={settings.registrationOpen}
        />

        <p className="mt-6 text-center text-xs text-[#4B5E76]">
          Đã đăng ký trước đó?{" "}
          <Link href="/tra-cuu" className="font-bold text-[#004A98] hover:underline">
            Tra cứu trạng thái hồ sơ tại đây
          </Link>
        </p>
      </main>
      <SiteFooter settings={settings} locale="vi" />
    </div>
  );
}

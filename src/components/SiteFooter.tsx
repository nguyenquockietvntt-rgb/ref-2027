import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import type { EventSettings, Locale } from "@/lib/types";

export function SiteFooter({
  settings,
  locale = "vi",
}: {
  settings: EventSettings;
  locale?: Locale;
}) {
  return (
    <footer className="bg-[#002B63] text-white no-print">
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
        {/* Closing Motto */}
        <div className="border-b border-white/15 pb-12 text-center">
          <p className="text-[11px] font-bold tracking-[0.22em] text-[#E7CB8F] uppercase">
            {locale === "vi"
              ? "Thông điệp Diễn đàn Kinh tế Kỷ lục 2027"
              : "Record Economic Forum 2027 Motto"}
          </p>
          <p className="mt-4 font-display text-2xl font-extrabold tracking-wide text-white uppercase sm:text-4xl leading-tight">
            {locale === "vi"
              ? settings.closingMottoVi
              : settings.closingMottoEn}
          </p>
        </div>

        {/* Links Grid */}
        <div className="grid gap-10 py-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <BrandLogo logoUrl={settings.logoUrl} dark />
            <p className="max-w-sm text-sm leading-relaxed text-blue-100/80">
              {locale === "vi" ? "Đơn vị tổ chức: " : "Organized by: "}
              <strong className="text-white">{settings.organizerName}</strong>
            </p>
            <p className="text-xs text-blue-100/65">
              {locale === "vi"
                ? "Chương trình dự kiến — Có thể điều chỉnh phù hợp thực tiễn."
                : "Tentative schedule — Subject to practical adjustments."}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold tracking-widest text-[#E7CB8F] uppercase">
              {locale === "vi" ? "Điều hướng nhanh" : "Quick Links"}
            </h4>
            <ul className="space-y-2 text-sm text-blue-100/85">
              <li><Link href="/#gioi-thieu" className="hover:text-white">{locale === "vi" ? "Tổng quan" : "Overview"}</Link></li>
              <li><Link href="/#chuong-trinh" className="hover:text-white">{locale === "vi" ? "Chương trình" : "Program"}</Link></li>
              <li><Link href="/#dien-gia" className="hover:text-white">{locale === "vi" ? "Diễn giả" : "Speakers"}</Link></li>
              <li><Link href="/dang-ky" className="hover:text-white">{locale === "vi" ? "Đăng ký tham dự" : "Register"}</Link></li>
              <li><Link href="/tra-cuu" className="hover:text-white">{locale === "vi" ? "Tra cứu hồ sơ" : "Status Lookup"}</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-bold tracking-widest text-[#E7CB8F] uppercase">
              {locale === "vi" ? "Liên hệ & Vận hành" : "Contact & Operations"}
            </h4>
            <ul className="space-y-2 text-sm text-blue-100/85">
              <li>
                Hotline:{" "}
                <span className="text-white">
                  {settings.hotline || (locale === "vi" ? "Đang cập nhật" : "To be updated")}
                </span>
              </li>
              <li>
                Email:{" "}
                <span className="text-white">
                  {settings.email || (locale === "vi" ? "Đang cập nhật" : "To be updated")}
                </span>
              </li>
              <li className="flex flex-wrap gap-3 pt-2 text-xs">
                {settings.facebookUrl && (
                  <a href={settings.facebookUrl} target="_blank" rel="noreferrer" className="underline hover:text-white">
                    Facebook
                  </a>
                )}
                {settings.zaloUrl && (
                  <a href={settings.zaloUrl} target="_blank" rel="noreferrer" className="underline hover:text-white">
                    Zalo
                  </a>
                )}
                {settings.websiteUrl && (
                  <a href={settings.websiteUrl} target="_blank" rel="noreferrer" className="underline hover:text-white">
                    Website
                  </a>
                )}
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-blue-100/75 sm:flex-row">
          <p>Copyright © 2027 Record Economic Forum.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/chinh-sach-bao-mat" className="hover:text-white">
              {locale === "vi" ? "Chính sách bảo mật" : "Privacy Policy"}
            </Link>
            <Link href="/dieu-khoan-dang-ky" className="hover:text-white">
              {locale === "vi" ? "Điều khoản đăng ký" : "Terms"}
            </Link>
            <Link href="/admin" className="hover:text-white">
              {locale === "vi" ? "Quản trị" : "Admin"}
            </Link>
            <Link href="/check-in" className="hover:text-white">
              QR Check-in
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

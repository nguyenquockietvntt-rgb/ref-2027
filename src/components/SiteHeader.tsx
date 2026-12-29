"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/#trang-chu", vi: "Trang chủ", en: "Home" },
  { href: "/#gioi-thieu", vi: "Giới thiệu", en: "Overview" },
  { href: "/#chuong-trinh", vi: "Chương trình", en: "Program" },
  { href: "/#dien-gia", vi: "Diễn giả", en: "Speakers" },
  { href: "/#hoat-dong", vi: "Hoạt động", en: "Experience" },
  { href: "/#doi-tac", vi: "Đối tác", en: "Partners" },
  { href: "/#dia-diem", vi: "Địa điểm", en: "Venue" },
  { href: "/#lien-he", vi: "Liên hệ", en: "Contact" },
];

export function SiteHeader({
  logoUrl,
  locale,
  onToggleLocale,
  showProgress = false,
}: {
  logoUrl?: string;
  locale: Locale;
  onToggleLocale?: (next: Locale) => void;
  showProgress?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (showProgress) {
        const docH =
          document.documentElement.scrollHeight - window.innerHeight;
        setProgress(docH > 0 ? Math.min(100, Math.max(0, (y / docH) * 100)) : 0);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [showProgress]);

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-40 transition-all duration-300 no-print",
        scrolled
          ? "bg-white/98 border-b border-[#D9E5F1] shadow-[0_8px_24px_rgba(0,43,99,0.06)]"
          : "glass-header border-b border-[#002B63]/6"
      )}
    >
      <div className="mx-auto flex h-[74px] max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="Trang chủ REF 2027">
          <BrandLogo logoUrl={logoUrl} />
        </Link>

        <nav
          className="hidden items-center gap-5 xl:flex"
          aria-label={locale === "vi" ? "Điều hướng chính" : "Main navigation"}
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[13.5px] font-medium text-[#2A3F5B] transition-colors hover:text-[#004A98] whitespace-nowrap"
            >
              {locale === "vi" ? item.vi : item.en}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {onToggleLocale && (
            <div
              className="inline-flex items-center rounded-full border border-[#D9E5F1] bg-[#F3F8FC] p-0.5 text-[11px] font-bold"
              role="group"
              aria-label="Chuyển ngôn ngữ"
            >
              <button
                type="button"
                onClick={() => onToggleLocale("vi")}
                className={cn(
                  "rounded-full px-2.5 py-1 transition-colors cursor-pointer",
                  locale === "vi"
                    ? "bg-[#002B63] text-white"
                    : "text-[#4B5E76] hover:text-[#002B63]"
                )}
              >
                VN
              </button>
              <button
                type="button"
                onClick={() => onToggleLocale("en")}
                className={cn(
                  "rounded-full px-2.5 py-1 transition-colors cursor-pointer",
                  locale === "en"
                    ? "bg-[#002B63] text-white"
                    : "text-[#4B5E76] hover:text-[#002B63]"
                )}
              >
                EN
              </button>
            </div>
          )}

          <Link
            href="/dang-ky"
            className="hidden sm:inline-flex h-10 items-center justify-center rounded-full bg-[#002B63] px-5 text-xs font-bold tracking-wide text-white uppercase transition-all hover:bg-[#004A98] hover:-translate-y-0.5 shadow-[0_6px_16px_rgba(0,43,99,0.2)]"
          >
            {locale === "vi" ? "Đăng ký tham dự" : "Register"}
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D9E5F1] bg-white text-[#002B63] xl:hidden cursor-pointer"
            aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Reading progress bar */}
      {showProgress && (
        <div className="h-[2px] w-full bg-transparent">
          <div
            className="h-full bg-gradient-to-r from-[#004A98] via-[#00C8F0] to-[#00865E] transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="border-t border-[#D9E5F1] bg-white px-4 pb-5 pt-2 shadow-xl xl:hidden">
          <div className="flex flex-col divide-y divide-[#EEF3F8]">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="py-3 text-sm font-medium text-[#0A203D] hover:text-[#004A98]"
              >
                {locale === "vi" ? item.vi : item.en}
              </Link>
            ))}
            <div className="flex flex-wrap gap-2 pt-4">
              <Link
                href="/dang-ky"
                onClick={() => setMenuOpen(false)}
                className="inline-flex flex-1 h-11 items-center justify-center rounded-full bg-[#002B63] px-5 text-xs font-bold text-white uppercase"
              >
                {locale === "vi" ? "Đăng ký tham dự" : "Register Now"}
              </Link>
              <Link
                href="/tra-cuu"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-11 items-center justify-center rounded-full border border-[#D9E5F1] px-4 text-xs font-semibold text-[#002B63]"
              >
                {locale === "vi" ? "Tra cứu" : "Lookup"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

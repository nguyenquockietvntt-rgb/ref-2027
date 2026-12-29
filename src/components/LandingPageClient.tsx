"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useInView } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Award,
  Building2,
  Calendar,
  CalendarPlus,
  ChevronDown,
  Clock,
  Cpu,
  ExternalLink,
  FileDown,
  Globe2,
  GraduationCap,
  Handshake,
  Infinity as InfinityIcon,
  Landmark,
  Layers,
  Leaf,
  Lightbulb,
  Mail,
  MapPin,
  MessageSquare,
  Mic,
  Newspaper,
  Phone,
  Play,
  Sparkles,
  UserRound,
  Users,
  X,
} from "lucide-react";
import type {
  HonorItem,
  Locale,
  PartnerTier,
  ProgramSession,
  SiteDataSnapshot,
  Speaker,
} from "@/lib/types";
import { PARTNER_TIER_LABELS } from "@/lib/types";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { HeroGlobe3D } from "./HeroGlobe3D";
import { EventCountdown } from "./EventCountdown";
import { RegistrationWizard } from "./RegistrationWizard";
import { Badge, Button, Modal } from "./ui/primitives";
import {
  buildGoogleCalendarUrl,
  buildOutlookCalendarUrl,
  downloadIcsFile,
} from "@/lib/calendar";
import { cn, formatVietnamDate } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

function CountUpStat({
  value,
  label,
  icon,
}: {
  value: number;
  label: string;
  icon: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let start: number | null = null;
    let raf = 0;
    const duration = 900;
    const step = (ts: number) => {
      if (start === null) start = ts;
      const p = Math.min(1, (ts - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(eased * value));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);

  return (
    <div
      ref={ref}
      className="flex flex-col items-center justify-center px-4 py-8 text-center"
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/8 text-[#00C8F0]">
        {icon}
      </div>
      <span className="tabular-nums font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        {String(display).padStart(2, "0")}
      </span>
      <span className="mt-2 text-xs font-bold tracking-[0.16em] text-blue-100/85 uppercase">
        {label}
      </span>
    </div>
  );
}

type AgendaFilter =
  | "all"
  | "morning"
  | "afternoon"
  | "digital"
  | "green"
  | "honor"
  | "panel";

export function LandingPageClient({
  data,
  mode,
}: {
  data: SiteDataSnapshot;
  mode: { database: string; email: string };
}) {
  const { settings, sessions, speakers, partners, honors, faqs, media } = data;
  const [locale, setLocale] = useState<Locale>("vi");
  const [agendaFilter, setAgendaFilter] = useState<AgendaFilter>("all");
  const [activeAxis, setActiveAxis] = useState<"digital" | "green" | null>(null);
  const [selectedSession, setSelectedSession] = useState<ProgramSession | null>(null);
  const [selectedSpeaker, setSelectedSpeaker] = useState<Speaker | null>(null);
  const [selectedHonor, setSelectedHonor] = useState<HonorItem | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string>(faqs[0]?.id || "");
  const [showTopBtn, setShowTopBtn] = useState(false);
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 700);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // GSAP subtle entrance reveals (respects reduced motion)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".gsap-reveal").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              once: true,
            },
          }
        );
      });
    }, pageRef);
    return () => ctx.revert();
  }, []);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (agendaFilter === "all") return true;
      if (agendaFilter === "morning") return s.period === "morning";
      if (agendaFilter === "afternoon") return s.period === "afternoon";
      if (agendaFilter === "digital") return s.pillar === "digital";
      if (agendaFilter === "green") return s.pillar === "green";
      if (agendaFilter === "honor") return s.pillar === "honor" || s.pillar === "gala";
      if (agendaFilter === "panel") return s.isPanel;
      return true;
    });
  }, [sessions, agendaFilter]);

  // Group filtered sessions cleanly by blockCode
  const groupedBlocks = useMemo(() => {
    const map = new Map<
      string,
      {
        blockCode: string;
        titleVi: string;
        titleEn: string;
        timeRange: string;
        pillar: ProgramSession["pillar"];
        items: ProgramSession[];
      }
    >();
    filteredSessions.forEach((s) => {
      const key = s.blockCode || "reception";
      if (!map.has(key)) {
        map.set(key, {
          blockCode: s.blockCode,
          titleVi: s.blockTitleVi,
          titleEn: s.blockTitleEn,
          timeRange: s.blockTimeRange,
          pillar: s.pillar,
          items: [],
        });
      }
      map.get(key)!.items.push(s);
    });
    return [...map.values()];
  }, [filteredSessions]);

  const groupedPartners = useMemo(() => {
    const order: PartnerTier[] = [
      "directing",
      "organizer",
      "co_organizer",
      "implementing",
      "co_creator",
      "strategic_partner",
      "sponsor",
      "media_partner",
    ];
    return order
      .map((tier) => ({
        tier,
        label: PARTNER_TIER_LABELS[tier][locale],
        items: partners
          .filter((p) => p.visible && p.tier === tier)
          .sort((a, b) => a.sortOrder - b.sortOrder),
      }))
      .filter((g) => g.items.length > 0);
  }, [partners, locale]);

  const filterTabs: { id: AgendaFilter; vi: string; en: string }[] = [
    { id: "all", vi: "Toàn bộ", en: "All" },
    { id: "morning", vi: "Buổi sáng", en: "Morning" },
    { id: "afternoon", vi: "Buổi chiều", en: "Afternoon" },
    { id: "digital", vi: "Chuyển đổi số", en: "Digital" },
    { id: "green", vi: "Chuyển đổi xanh", en: "Green" },
    { id: "honor", vi: "Lễ tôn vinh", en: "Honors & Gala" },
    { id: "panel", vi: "Tọa đàm", en: "Panels" },
  ];

  const audiences = [
    {
      icon: Landmark,
      vi: "Lãnh đạo và nhà quản lý",
      en: "Leaders & Policymakers",
    },
    {
      icon: Lightbulb,
      vi: "Chuyên gia và nhà khoa học",
      en: "Experts & Scientists",
    },
    {
      icon: Award,
      vi: "Kỷ lục gia Việt Nam và thế giới",
      en: "Vietnam & World Record Holders",
    },
    {
      icon: Building2,
      vi: "Doanh nhân và doanh nghiệp",
      en: "Entrepreneurs & Enterprises",
    },
    {
      icon: GraduationCap,
      vi: "Viện nghiên cứu và trường đại học",
      en: "Research Institutes & Universities",
    },
    {
      icon: Sparkles,
      vi: "Nhà sáng tạo và nhà khởi nghiệp",
      en: "Creators & Startups",
    },
    {
      icon: Newspaper,
      vi: "Cơ quan báo chí và truyền thông",
      en: "Press & Media Agencies",
    },
    {
      icon: Globe2,
      vi: "Tổ chức quốc tế và cộng đồng",
      en: "International & Community Orgs",
    },
  ];

  const pillarColor = (pillar: ProgramSession["pillar"]) => {
    switch (pillar) {
      case "green":
        return {
          bar: "border-[#00865E]",
          badge: "green" as const,
          num: "bg-[#00865E] text-white",
          time: "text-[#006B4B]",
          ring: "hover:border-[#00865E]/40",
        };
      case "honor":
        return {
          bar: "border-[#C99A42]",
          badge: "gold" as const,
          num: "bg-[#C99A42] text-[#001A3D]",
          time: "text-[#8C6313]",
          ring: "hover:border-[#C99A42]/50",
        };
      case "gala":
        return {
          bar: "border-[#002B63]",
          badge: "navy" as const,
          num: "bg-[#002B63] text-white",
          time: "text-[#002B63]",
          ring: "hover:border-[#002B63]/35",
        };
      default:
        return {
          bar: "border-[#0077CE]",
          badge: "blue" as const,
          num: "bg-[#0077CE] text-white",
          time: "text-[#004A98]",
          ring: "hover:border-[#0077CE]/45",
        };
    }
  };

  return (
    <div ref={pageRef} className="min-h-screen bg-white text-[#0A203D]">
      <SiteHeader
        logoUrl={settings.logoUrl}
        locale={locale}
        onToggleLocale={setLocale}
        showProgress
      />

      <main className="pt-[74px]">
        {/* ================================================================
            SECTION 02 — HERO BANNER (90-100vh, 48% left / 52% right 3D KV)
            ================================================================ */}
        <section
          id="trang-chu"
          className="relative flex min-h-[calc(92vh-74px)] items-center overflow-hidden bg-gradient-to-b from-white via-[#F5FAFF] to-[#EEF6FC] py-12 lg:py-14"
        >
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
            {/* Left 48% (col-span-6 tuned to 48% on xl) */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 xl:col-span-5 xl:pr-2"
            >
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#0077CE] uppercase">
                {locale === "vi" ? settings.eventTitleVi : settings.eventTitleEn}
              </p>

              <h1 className="mt-4 font-display text-[clamp(2.2rem,4.3vw,3.55rem)] font-extrabold leading-[1.16] tracking-[-0.025em] text-[#002B63] uppercase">
                {locale === "vi" ? settings.themeVi : settings.themeEn}
              </h1>

              <div className="mt-5 border-l-2 border-[#00865E] pl-4">
                <p className="text-[11px] font-bold tracking-[0.18em] text-[#4B5E76] uppercase">
                  {locale === "vi" ? settings.dualLabelVi : settings.dualLabelEn}
                </p>
                <p className="mt-1 text-base font-extrabold tracking-wide text-[#004A98] uppercase sm:text-lg">
                  {locale === "vi" ? settings.sloganVi : settings.sloganEn}
                </p>
              </div>

              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[#354B66]">
                {locale === "vi" ? settings.messageVi : settings.messageEn}
              </p>

              {/* Event Metadata Row */}
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm font-semibold text-[#002B63]">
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
                  {settings.venueName
                    ? settings.venueName
                    : locale === "vi"
                    ? settings.cityVi
                    : settings.cityEn}
                </span>
              </div>

              {/* Live Countdown */}
              <div className="mt-6">
                <EventCountdown
                  eventDate={settings.eventDate}
                  startTime={settings.startTime}
                  locale={locale}
                />
              </div>

              {/* Dual CTAs */}
              <div className="mt-6 flex flex-wrap items-center gap-3 lg:flex-nowrap">
                <Link
                  href="/dang-ky"
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#002B63] px-6 text-xs font-extrabold tracking-wider text-white uppercase shadow-[0_10px_28px_rgba(0,43,99,0.22)] transition-all hover:bg-[#004A98] hover:-translate-y-0.5"
                >
                  {locale === "vi" ? "Đăng ký tham dự" : "Register Now"}
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href="#chuong-trinh"
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full border border-[#002B63]/20 bg-white px-5 text-xs font-bold tracking-wider text-[#002B63] uppercase transition-all hover:border-[#002B63] hover:bg-[#F3F8FC]"
                >
                  {locale === "vi" ? "Khám phá chương trình" : "Explore Program"}
                  <ArrowDown className="h-4 w-4" />
                </a>

                {settings.introVideoUrl && (
                  <button
                    type="button"
                    onClick={() => setVideoOpen(true)}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#0077CE]/30 bg-[#F3F8FC] px-5 text-xs font-bold text-[#004A98] hover:bg-[#E4F0FB] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {locale === "vi" ? "Xem video" : "Watch video"}
                  </button>
                )}
              </div>
            </motion.div>

            {/* Right 52% — 3D Key Visual Globe */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 xl:col-span-7"
            >
              <HeroGlobe3D imageUrl={settings.heroImageUrl} />
            </motion.div>
          </div>
        </section>

        {/* ================================================================
            SECTION 03 — KEY STATS BAR (Navy + Count Up + Line-Art Icons)
            ================================================================ */}
        <section className="bg-[#002B63] text-white" aria-label="Những con số nổi bật">
          <div className="mx-auto grid max-w-[1280px] grid-cols-2 divide-x divide-white/10 lg:grid-cols-4">
            <CountUpStat
              value={6}
              label={locale === "vi" ? "Hợp phần" : "Modules"}
              icon={<Layers className="h-5 w-5" />}
            />
            <CountUpStat
              value={10}
              label={locale === "vi" ? "Phiên chuyên đề" : "Sessions"}
              icon={<Mic className="h-5 w-5" />}
            />
            <CountUpStat
              value={6}
              label={locale === "vi" ? "Doanh nghiệp" : "Enterprises"}
              icon={<Building2 className="h-5 w-5" />}
            />
            <CountUpStat
              value={2}
              label={locale === "vi" ? "Tọa đàm" : "Panels"}
              icon={<MessageSquare className="h-5 w-5" />}
            />
          </div>
        </section>

        {/* ================================================================
            SECTION 04 — OVERVIEW (Editorial text + Auditorium + 3 Values)
            ================================================================ */}
        <section id="gioi-thieu" className="bg-white py-20 lg:py-28">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="gsap-reveal lg:col-span-6">
                <p className="text-xs font-extrabold tracking-[0.2em] text-[#0077CE] uppercase">
                  {locale === "vi" ? "Tổng quan diễn đàn" : "Forum Overview"}
                </p>
                <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-[#002B63] uppercase sm:text-4xl">
                  {locale === "vi"
                    ? "Kiến tạo giá trị trong kỷ nguyên chuyển đổi kép"
                    : "Creating Value in the Era of Dual Transformation"}
                </h2>
                <p className="mt-6 text-[15.5px] leading-relaxed text-[#354B66]">
                  {locale === "vi"
                    ? "Diễn đàn Kinh tế Kỷ lục 2027 là không gian kết nối các nhà khoa học, nhà quản lý, chuyên gia, doanh nhân, Kỷ lục gia và cộng đồng sáng tạo nhằm thúc đẩy nghiên cứu, chia sẻ tri thức và phát triển những mô hình giá trị mới trong tiến trình chuyển đổi kép."
                    : "The Record Economic Forum 2027 convenes scientists, policymakers, experts, entrepreneurs, record holders, and creative communities to advance research, knowledge sharing, and new value models across the dual transformation."}
                </p>
                <p className="mt-4 text-[15.5px] leading-relaxed text-[#354B66]">
                  {locale === "vi"
                    ? "Trên cơ sở lý luận Phát triển bền vững chủ động, Diễn đàn hướng đến việc nhận diện, xác lập, phát triển và chuyển hóa vốn giá trị kỷ lục nội dung thành nguồn lực phục vụ tăng trưởng kinh tế, văn hóa và xã hội."
                    : "Grounded in the theory of Proactive Sustainable Development, the Forum identifies, certifies, develops, and converts record-level content value capital into resources for economic, cultural, and social growth."}
                </p>

                <div className="mt-8 grid gap-6 border-t border-[#D9E5F1] pt-7 sm:grid-cols-3">
                  <div>
                    <span className="text-xs font-bold tracking-widest text-[#0077CE] tabular-nums">01</span>
                    <h3 className="mt-1 text-base font-bold text-[#002B63]">
                      {locale === "vi" ? "Kết nối tri thức" : "Connect Knowledge"}
                    </h3>
                  </div>
                  <div>
                    <span className="text-xs font-bold tracking-widest text-[#00865E] tabular-nums">02</span>
                    <h3 className="mt-1 text-base font-bold text-[#002B63]">
                      {locale === "vi" ? "Phát triển giá trị" : "Develop Value"}
                    </h3>
                  </div>
                  <div>
                    <span className="text-xs font-bold tracking-widest text-[#C99A42] tabular-nums">03</span>
                    <h3 className="mt-1 text-base font-bold text-[#002B63]">
                      {locale === "vi" ? "Đồng kiến tạo tương lai" : "Co-create the Future"}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="gsap-reveal lg:col-span-6">
                <div className="relative overflow-hidden rounded-[24px] border border-[#D9E5F1] shadow-[0_24px_56px_rgba(0,43,99,0.1)]">
                  <Image
                    src="/images/summit-hall-overview.webp"
                    alt="Không gian hội trường Diễn đàn Kinh tế Kỷ lục"
                    width={1344}
                    height={756}
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-4 bg-[#002B63] px-6 py-4 text-white">
                    <div>
                      <p className="text-[11px] font-bold tracking-[0.16em] text-[#E7CB8F] uppercase">
                        {locale === "vi" ? "Đơn vị tổ chức" : "Organizer"}
                      </p>
                      <p className="mt-0.5 text-sm font-bold">
                        {settings.organizerName}
                      </p>
                    </div>
                    {settings.introVideoUrl && (
                      <button
                        type="button"
                        onClick={() => setVideoOpen(true)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#002B63] transition-transform hover:scale-105 cursor-pointer"
                        aria-label="Phát video giới thiệu"
                      >
                        <Play className="h-4 w-4 fill-current" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION 05 — DUAL TRANSFORMATION SPLIT (Interactive + Infinity)
            ================================================================ */}
        <section className="bg-[#F3F8FC] py-20 lg:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center gsap-reveal">
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#004A98] uppercase">
                {locale === "vi" ? "Hai trục chuyển đổi" : "Dual Transformation Axes"}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#002B63] uppercase sm:text-4xl">
                {locale === "vi"
                  ? "Chuyển đổi số gắn liền Chuyển đổi xanh"
                  : "Digital Transformation meets Green Transformation"}
              </h2>
            </div>

            <div className="relative mt-12 flex flex-col overflow-hidden rounded-[24px] border border-[#D9E5F1] bg-white shadow-[0_20px_54px_rgba(0,43,99,0.08)] lg:flex-row">
              {/* Left Digital Axis */}
              <div
                onMouseEnter={() => setActiveAxis("digital")}
                onMouseLeave={() => setActiveAxis(null)}
                className={cn(
                  "group relative flex min-h-[420px] flex-1 flex-col justify-end overflow-hidden p-8 text-white transition-all duration-500 ease-out sm:p-10",
                  activeAxis === "digital"
                    ? "lg:flex-[1.35]"
                    : activeAxis === "green"
                    ? "lg:flex-[0.8]"
                    : "lg:flex-1"
                )}
              >
                <Image
                  src="/images/digital-twin-gallery.webp"
                  alt="Không gian Chuyển đổi số và Digital Twin"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#002B63]/95 via-[#004A98]/72 to-[#0077CE]/35" />
                <div className="relative z-10">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wider uppercase backdrop-blur-sm">
                    <Cpu className="h-3.5 w-3.5 text-[#00C8F0]" />
                    09:25 – 11:15 · {locale === "vi" ? "Buổi sáng" : "Morning"}
                  </span>
                  <h3 className="mt-4 font-display text-3xl font-extrabold uppercase sm:text-4xl">
                    {locale === "vi" ? "Chuyển đổi số" : "Digital Transformation"}
                  </h3>
                  <ul className="mt-5 grid grid-cols-1 gap-x-4 gap-y-2 text-sm text-blue-50 sm:grid-cols-2">
                    <li>• {locale === "vi" ? "Trí tuệ nhân tạo AI" : "Artificial Intelligence"}</li>
                    <li>• {locale === "vi" ? "Bản sao số Digital Twin" : "Digital Twin"}</li>
                    <li>• {locale === "vi" ? "Số hóa di sản" : "Heritage Digitization"}</li>
                    <li>• {locale === "vi" ? "Triển lãm số" : "Digital Exhibitions"}</li>
                    <li>• {locale === "vi" ? "Tài sản số" : "Digital Assets"}</li>
                    <li>• {locale === "vi" ? "Phát triển kinh tế sáng tạo" : "Creative Economy"}</li>
                  </ul>
                  <a
                    href="#chuong-trinh"
                    onClick={() => setAgendaFilter("digital")}
                    className="mt-6 inline-flex items-center gap-2 text-xs font-bold tracking-wider text-[#00C8F0] uppercase hover:underline"
                  >
                    {locale === "vi" ? "Xem phiên Chuyển đổi số" : "View Digital Sessions"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Center Infinity Symbol linking both axes */}
              <div className="pointer-events-none z-20 flex items-center justify-center bg-[#002B63] py-3 lg:absolute lg:top-1/2 lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:h-20 lg:w-20 lg:rounded-full lg:border-4 lg:border-white lg:bg-gradient-to-r lg:from-[#004A98] lg:to-[#00865E] lg:shadow-xl">
                <InfinityIcon className="h-9 w-9 text-white" strokeWidth={2.2} />
              </div>

              {/* Right Green Axis */}
              <div
                onMouseEnter={() => setActiveAxis("green")}
                onMouseLeave={() => setActiveAxis(null)}
                className={cn(
                  "group relative flex min-h-[420px] flex-1 flex-col justify-end overflow-hidden p-8 text-white transition-all duration-500 ease-out sm:p-10",
                  activeAxis === "green"
                    ? "lg:flex-[1.35]"
                    : activeAxis === "digital"
                    ? "lg:flex-[0.8]"
                    : "lg:flex-1"
                )}
              >
                <Image
                  src="/images/green-architecture-forum.webp"
                  alt="Kiến trúc xanh và phát triển bền vững"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#033A2A]/95 via-[#006B4B]/74 to-[#00865E]/35" />
                <div className="relative z-10">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wider uppercase backdrop-blur-sm">
                    <Leaf className="h-3.5 w-3.5 text-[#63C947]" />
                    14:00 – 16:10 · {locale === "vi" ? "Buổi chiều" : "Afternoon"}
                  </span>
                  <h3 className="mt-4 font-display text-3xl font-extrabold uppercase sm:text-4xl">
                    {locale === "vi" ? "Chuyển đổi xanh" : "Green Transformation"}
                  </h3>
                  <ul className="mt-5 grid grid-cols-1 gap-x-4 gap-y-2 text-sm text-emerald-50 sm:grid-cols-2">
                    <li>• {locale === "vi" ? "Kinh tế tuần hoàn" : "Circular Economy"}</li>
                    <li>• {locale === "vi" ? "Vật liệu xanh" : "Green Materials"}</li>
                    <li>• {locale === "vi" ? "Nông nghiệp bền vững" : "Sustainable Agriculture"}</li>
                    <li>• {locale === "vi" ? "Quản trị ESG" : "ESG Governance"}</li>
                    <li>• {locale === "vi" ? "Năng lượng tái tạo" : "Renewable Energy"}</li>
                    <li>• {locale === "vi" ? "Phát triển bền vững chủ động" : "Proactive Sustainability"}</li>
                  </ul>
                  <a
                    href="#chuong-trinh"
                    onClick={() => setAgendaFilter("green")}
                    className="mt-6 inline-flex items-center gap-2 text-xs font-bold tracking-wider text-[#A8F08D] uppercase hover:underline"
                  >
                    {locale === "vi" ? "Xem phiên Chuyển đổi xanh" : "View Green Sessions"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION 06 — INTERACTIVE TIMELINE AGENDA
            ================================================================ */}
        <section id="chuong-trinh" className="bg-white py-20 lg:py-28">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end gsap-reveal">
              <div>
                <p className="text-xs font-extrabold tracking-[0.2em] text-[#0077CE] uppercase">
                  {locale === "vi"
                    ? `Khung giờ ${settings.startTime} – ${settings.endTime} · Ngày ${formatVietnamDate(settings.eventDate)}`
                    : `${settings.startTime} – ${settings.endTime} · ${formatVietnamDate(settings.eventDate)}`}
                </p>
                <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#002B63] uppercase sm:text-4xl">
                  {locale === "vi" ? "Chương trình Diễn đàn" : "Forum Program"}
                </h2>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {filterTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAgendaFilter(tab.id)}
                    className={cn(
                      "shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-all cursor-pointer",
                      agendaFilter === tab.id
                        ? "border-[#002B63] bg-[#002B63] text-white"
                        : "border-[#D9E5F1] bg-white text-[#354B66] hover:border-[#002B63]/40"
                    )}
                  >
                    {locale === "vi" ? tab.vi : tab.en}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-12 space-y-12">
              {groupedBlocks.map((block) => {
                const style = pillarColor(block.pillar);
                return (
                  <div key={block.blockCode || "reception"}>
                    <div
                      className={cn(
                        "flex flex-wrap items-center justify-between gap-3 border-b-2 pb-3",
                        style.bar
                      )}
                    >
                      <div className="flex items-center gap-3">
                        {block.blockCode && (
                          <span
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums",
                              style.num
                            )}
                          >
                            {block.blockCode}
                          </span>
                        )}
                        <h3 className="font-display text-xl font-extrabold text-[#002B63] sm:text-2xl">
                          {locale === "vi" ? block.titleVi : block.titleEn}
                        </h3>
                      </div>
                      <span
                        className={cn(
                          "tabular-nums text-sm font-bold",
                          style.time
                        )}
                      >
                        {block.timeRange}
                      </span>
                    </div>

                    <div className="mt-4 divide-y divide-[#E7EEF5]">
                      {block.items.map((session) => (
                        <div
                          key={session.id}
                          className={cn(
                            "grid grid-cols-1 gap-4 py-5 transition-colors sm:grid-cols-12 sm:items-start",
                            session.isPanel &&
                              (session.pillar === "green"
                                ? "my-3 rounded-[18px] border border-[#00865E]/20 bg-[#EEF8F4] px-5 py-6"
                                : "my-3 rounded-[18px] border border-[#0077CE]/20 bg-[#F0F7FE] px-5 py-6")
                          )}
                        >
                          <div className="sm:col-span-2">
                            <span
                              className={cn(
                                "tabular-nums text-sm font-extrabold",
                                style.time
                              )}
                            >
                              {session.timeStart} – {session.timeEnd}
                            </span>
                            <div className="mt-1">
                              <Badge variant={style.badge}>
                                {session.sessionCode}
                              </Badge>
                            </div>
                          </div>

                          <div className="sm:col-span-7 space-y-1.5">
                            <p className="text-[11px] font-bold tracking-wider text-[#4B5E76] uppercase">
                              {locale === "vi"
                                ? session.typeLabelVi
                                : session.typeLabelEn}
                              {session.isProposed && (
                                <span className="ml-2 rounded bg-[#00865E]/12 px-1.5 py-0.5 text-[10px] font-bold text-[#006B4B]">
                                  {locale === "vi" ? "Dự kiến" : "Tentative"}
                                </span>
                              )}
                            </p>
                            <h4 className="text-base font-bold leading-snug text-[#002B63] sm:text-lg">
                              {locale === "vi" ? session.titleVi : session.titleEn}
                            </h4>
                            <p className="text-sm text-[#4B5E76]">
                              {locale === "vi"
                                ? session.descriptionVi
                                : session.descriptionEn}
                            </p>
                            {session.speakerNames.length > 0 && (
                              <p className="pt-1 text-xs font-semibold text-[#004A98]">
                                {session.isPanel
                                  ? locale === "vi"
                                    ? "Chủ trì & Khách mời: "
                                    : "Panel: "
                                  : locale === "vi"
                                  ? "Diễn giả: "
                                  : "Speaker: "}
                                <span className="text-[#0A203D]">
                                  {session.speakerNames.join(" · ")}
                                </span>
                              </p>
                            )}
                            {session.suggestedTopics && (
                              <p className="pt-1 text-xs text-[#4B5E76]">
                                <strong className="text-[#002B63]">
                                  {locale === "vi" ? "Gợi ý chủ đề: " : "Suggested topics: "}
                                </strong>
                                {session.suggestedTopics}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 sm:col-span-3 sm:justify-end">
                            <button
                              type="button"
                              onClick={() => setSelectedSession(session)}
                              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D9E5F1] bg-white px-3.5 text-xs font-semibold text-[#002B63] transition-colors hover:border-[#002B63] cursor-pointer"
                            >
                              {locale === "vi" ? "Chi tiết" : "Details"}
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadIcsFile(settings, session)}
                              title={locale === "vi" ? "Thêm vào lịch (.ics)" : "Add to calendar (.ics)"}
                              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F3F8FC] px-3 text-xs font-semibold text-[#004A98] transition-colors hover:bg-[#E1EEF9] cursor-pointer"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" />
                              <span className="hidden md:inline">
                                {locale === "vi" ? "Lưu lịch" : "Save"}
                              </span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-14 flex flex-wrap items-center justify-center gap-4 border-t border-[#D9E5F1] pt-10">
              <Link
                href={settings.programPdfUrl || "/chuong-trinh-pdf"}
                target={settings.programPdfUrl ? "_blank" : undefined}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[#002B63]/25 bg-white px-7 text-xs font-extrabold tracking-wider text-[#002B63] uppercase transition-all hover:border-[#002B63] hover:bg-[#F3F8FC]"
              >
                <FileDown className="h-4 w-4" />
                {locale === "vi" ? "Tải chương trình PDF" : "Download Program PDF"}
              </Link>
              <Link
                href="/dang-ky"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#002B63] px-8 text-xs font-extrabold tracking-wider text-white uppercase shadow-[0_8px_22px_rgba(0,43,99,0.2)] transition-all hover:bg-[#004A98]"
              >
                {locale === "vi" ? "Đăng ký tham dự" : "Register Now"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION 07 — SPEAKERS & GUESTS (Silhouette placeholders if no photo)
            ================================================================ */}
        <section id="dien-gia" className="bg-[#F3F8FC] py-20 lg:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl gsap-reveal">
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#0077CE] uppercase">
                {locale === "vi" ? "Diễn giả & Khách mời" : "Speakers & Guests"}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#002B63] uppercase sm:text-4xl">
                {locale === "vi"
                  ? "Danh sách diễn giả dự kiến"
                  : "Featured Speakers (Tentative)"}
              </h2>
              <p className="mt-3 text-sm text-[#4B5E76]">
                {locale === "vi"
                  ? "Ảnh chân dung thật và hồ sơ tiểu sử chi tiết sẽ được cập nhật trực tiếp từ Ban tổ chức trong hệ thống CMS."
                  : "Official portraits and biographies will be uploaded by the Organizing Committee via CMS."}
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {speakers.map((sp) => (
                <article
                  key={sp.id}
                  className={cn(
                    "group flex flex-col overflow-hidden rounded-[20px] border bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(0,43,99,0.09)]",
                    sp.isGroupPlaceholder
                      ? "border-dashed border-[#A8C1DA]"
                      : "border-[#D9E5F1]"
                  )}
                >
                  {/* Portrait or refined silhouette placeholder */}
                  <div className="relative flex aspect-[4/3] items-end justify-center overflow-hidden bg-gradient-to-b from-[#EDF4FB] to-[#DCE8F5]">
                    {sp.photoUrl ? (
                      <Image
                        src={sp.photoUrl}
                        alt={`${sp.title} ${sp.fullName}`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center text-[#5B7796]">
                        {sp.isGroupPlaceholder ? (
                          <Users className="h-20 w-20 stroke-[1.2] text-[#004A98]/45" />
                        ) : (
                          <UserRound className="h-24 w-24 stroke-[1.1] text-[#002B63]/35" />
                        )}
                        <span className="mt-2 rounded-full bg-white/75 px-3 py-0.5 text-[10.5px] font-semibold text-[#4B5E76]">
                          {locale === "vi" ? "Ảnh đang cập nhật" : "Photo pending"}
                        </span>
                      </div>
                    )}
                    {sp.isTentative && (
                      <span className="absolute top-3 right-3 rounded-full border border-[#C99A42]/35 bg-white/92 px-2.5 py-0.5 text-[10px] font-bold text-[#8C6313]">
                        {locale === "vi" ? "Dự kiến" : "Tentative"}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-[11px] font-extrabold tracking-widest text-[#0077CE] uppercase">
                      {sp.title}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold text-[#002B63]">
                      {sp.fullName}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-[#354B66]">
                      {locale === "vi" ? sp.roleVi : sp.roleEn}
                    </p>
                    <p className="mt-0.5 text-xs text-[#647991]">
                      {locale === "vi" ? sp.organizationVi : sp.organizationEn}
                    </p>

                    <p className="mt-4 flex-1 border-t border-[#EEF3F8] pt-3 text-xs leading-relaxed text-[#4B5E76]">
                      {locale === "vi" ? sp.topicVi : sp.topicEn}
                    </p>

                    <button
                      type="button"
                      onClick={() => setSelectedSpeaker(sp)}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#004A98] hover:text-[#002B63] cursor-pointer"
                    >
                      {locale === "vi" ? "Xem hồ sơ" : "View Profile"}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION 08 — EXPERIENCE BENTO GRID (8 Activities)
            ================================================================ */}
        <section id="hoat-dong" className="bg-white py-20 lg:py-28">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl gsap-reveal">
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#00865E] uppercase">
                {locale === "vi" ? "Không gian trải nghiệm" : "Experience Spaces"}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#002B63] uppercase sm:text-4xl">
                {locale === "vi"
                  ? "08 hoạt động nổi bật tại diễn đàn"
                  : "8 Signature Forum Experiences"}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[210px]">
              {media.slice(0, 8).map((item, idx) => {
                const spanClass =
                  idx === 0
                    ? "lg:col-span-2 lg:row-span-2"
                    : idx === 5
                    ? "lg:col-span-2"
                    : idx === 4
                    ? "lg:row-span-2"
                    : "";
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "group relative min-h-[220px] overflow-hidden rounded-[20px] border border-[#D9E5F1] bg-[#002B63]",
                      spanClass
                    )}
                  >
                    <Image
                      src={item.imageUrl}
                      alt={locale === "vi" ? item.titleVi : item.titleEn}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#001A3D]/90 via-[#002B63]/35 to-transparent transition-opacity duration-300 group-hover:from-[#001A3D]/95" />
                    <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                      <span className="text-[10px] font-bold tracking-[0.18em] text-[#E7CB8F] uppercase">
                        0{idx + 1}
                      </span>
                      <h3 className="mt-1 font-display text-lg font-bold leading-snug">
                        {locale === "vi" ? item.titleVi : item.titleEn}
                      </h3>
                      <p className="mt-1 text-xs text-blue-100/85">
                        {locale === "vi" ? item.subtitleVi : item.subtitleEn}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION 09 — RECORD HONOR (Dark Navy + Gold + Bronze Drum Stage)
            ================================================================ */}
        <section
          id="ton-vinh"
          className="relative overflow-hidden bg-[#002B63] py-24 text-white lg:py-28"
        >
          <Image
            src="/images/honor-bronze-drum-bg.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-top opacity-85"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#002B63]/35 via-[#002B63]/45 to-[#001A3D]/90"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center gsap-reveal">
              <p className="text-xs font-extrabold tracking-[0.22em] text-[#E7CB8F] uppercase">
                {locale === "vi"
                  ? "Hợp phần 03 · 11:15 – 12:00"
                  : "Module 03 · 11:15 – 12:00"}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white uppercase sm:text-4xl">
                {locale === "vi"
                  ? "Tôn vinh giá trị Kỷ lục"
                  : "Honoring Record-Level Value"}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-blue-100/85 sm:text-base">
                {locale === "vi"
                  ? "Ghi nhận những dấu ấn và thành tựu tiêu biểu trong năm 2026 trên sân khấu trống đồng và ánh sáng vàng kim."
                  : "Celebrating distinguished 2026 milestones across four official forms of recognition."}
              </p>
            </div>

            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {honors.map((hn) => (
                <article
                  key={hn.id}
                  className="flex flex-col rounded-[20px] border border-[#C99A42]/35 bg-[#001F4A]/70 p-6 backdrop-blur-md transition-all hover:border-[#E7CB8F]/70 hover:-translate-y-1"
                >
                  <div className="mb-5 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-[#C99A42]/25 bg-gradient-to-br from-[#002B63] to-[#001735]">
                    {hn.imageUrl ? (
                      <Image
                        src={hn.imageUrl}
                        alt={locale === "vi" ? hn.titleVi : hn.titleEn}
                        width={360}
                        height={270}
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-[#E7CB8F]">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#C99A42]/50 bg-[#C99A42]/10">
                          <Award className="h-8 w-8" strokeWidth={1.5} />
                        </div>
                        <span className="tabular-nums text-[10px] font-bold tracking-[0.2em] text-[#E7CB8F]/80 uppercase">
                          {locale === "vi" ? "Hạng mục" : "Award"} {hn.code}
                        </span>
                      </div>
                    )}
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">
                    {locale === "vi" ? hn.titleVi : hn.titleEn}
                  </h3>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-blue-100/80">
                    {locale === "vi" ? hn.summaryVi : hn.summaryEn}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedHonor(hn)}
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#E7CB8F] hover:text-white cursor-pointer"
                  >
                    {locale === "vi" ? "Tìm hiểu thêm" : "Learn more"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION 10 — TARGET AUDIENCE (8 Groups, clean typographic grid)
            ================================================================ */}
        <section className="bg-white py-20 lg:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center gsap-reveal">
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#0077CE] uppercase">
                {locale === "vi" ? "Đối tượng tham dự" : "Who Should Attend"}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#002B63] uppercase sm:text-4xl">
                {locale === "vi"
                  ? "Cộng đồng hội tụ tại diễn đàn"
                  : "Eight Core Delegate Communities"}
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-6 border-t border-[#D9E5F1] pt-10 sm:grid-cols-2 lg:grid-cols-4">
              {audiences.map((aud) => {
                const Icon = aud.icon;
                return (
                  <div
                    key={aud.vi}
                    className="flex items-start gap-4 border-b border-[#EEF3F8] pb-6"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F3F8FC] text-[#004A98]">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <p className="pt-1.5 text-sm font-bold leading-snug text-[#002B63]">
                      {locale === "vi" ? aud.vi : aud.en}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION 11 — ORGANIZERS & PARTNERS (Auto-hides empty tiers)
            ================================================================ */}
        <section id="doi-tac" className="bg-[#F3F8FC] py-20 lg:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center gsap-reveal">
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#004A98] uppercase">
                {locale === "vi"
                  ? "Đơn vị tổ chức & Đồng hành"
                  : "Organizers & Partners"}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#002B63] uppercase sm:text-4xl">
                {locale === "vi"
                  ? "Hệ sinh thái đồng kiến tạo"
                  : "Co-Creation Ecosystem"}
              </h2>
            </div>

            <div className="mt-12 space-y-10">
              {groupedPartners.map((group) => (
                <div key={group.tier} className="text-center">
                  <p className="text-[11px] font-bold tracking-[0.2em] text-[#4B5E76] uppercase">
                    {group.label}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-6">
                    {group.items.map((partner) => {
                      const sizeClass =
                        partner.scale === "lg"
                          ? "px-10 py-6 text-base"
                          : partner.scale === "sm"
                          ? "px-5 py-3 text-xs"
                          : "px-7 py-4 text-sm";
                      const content = (
                        <div
                          className={cn(
                            "flex items-center justify-center rounded-2xl border border-[#D9E5F1] bg-white font-display font-extrabold tracking-wide text-[#002B63] shadow-xs transition-shadow hover:shadow-md",
                            sizeClass
                          )}
                        >
                          {partner.logoUrl ? (
                            <Image
                              src={partner.logoUrl}
                              alt={partner.name}
                              width={220}
                              height={72}
                              className="h-12 w-auto object-contain"
                            />
                          ) : (
                            partner.name
                          )}
                        </div>
                      );
                      return partner.websiteUrl ? (
                        <a
                          key={partner.id}
                          href={partner.websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {content}
                        </a>
                      ) : (
                        <div key={partner.id}>{content}</div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            EMBEDDED REGISTRATION SECTION (#dang-ky)
            ================================================================ */}
        <section id="dang-ky" className="bg-white py-20 lg:py-28">
          <div className="mx-auto grid max-w-[1280px] gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#0077CE] uppercase">
                {locale === "vi" ? "Đăng ký tham dự" : "Registration"}
              </p>
              <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-[#002B63] uppercase sm:text-4xl">
                {locale === "vi"
                  ? "Xác nhận tham dự Diễn đàn 2027"
                  : "Reserve Your Seat for 2027"}
              </h2>
              <p className="text-sm leading-relaxed text-[#4B5E76]">
                {locale === "vi"
                  ? "Hoàn tất đăng ký 3 bước để nhận mã hồ sơ duy nhất (REF2027-XXXXXX). Sau khi Ban tổ chức phê duyệt, vé điện tử QR Code bảo mật sẽ sẵn sàng để check-in."
                  : "Complete 3 steps to receive your unique code (REF2027-XXXXXX). Your secure QR e-ticket activates after organizer approval."}
              </p>

              <div className="space-y-2.5 pt-2 text-xs text-[#354B66]">
                <p className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#0077CE]" />
                  {formatVietnamDate(settings.eventDate)} · {settings.startTime} – {settings.endTime}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#00865E]" />
                  {settings.venueName
                    ? `${settings.venueName} — ${settings.venueAddress}`
                    : `${settings.cityVi} (địa điểm cụ thể cập nhật trong CMS)`}
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/tra-cuu"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D9E5F1] px-4 text-xs font-bold text-[#002B63] hover:bg-[#F3F8FC]"
                >
                  {locale === "vi" ? "Tra cứu trạng thái đăng ký" : "Check Status"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {mode.database === "demo-file" && (
                <div className="rounded-xl border border-[#C99A42]/35 bg-[#FFFAEB] px-4 py-3 text-[11.5px] leading-relaxed text-[#7B560E]">
                  <strong>Chế độ Demo cục bộ:</strong> Dữ liệu đăng ký được lưu thật trên máy chủ cục bộ để kiểm thử.{" "}
                  {mode.email === "unconfigured" &&
                    "Dịch vụ email (Resend/SMTP) chưa cấu hình nên hệ thống không giả lập gửi email."}
                </div>
              )}
            </div>

            <div className="lg:col-span-7">
              <RegistrationWizard
                locale={locale}
                registrationOpen={settings.registrationOpen}
                compact
              />
            </div>
          </div>
        </section>

        {/* ================================================================
            VENUE & CONTACT (#dia-diem / #lien-he)
            ================================================================ */}
        <section id="dia-diem" className="bg-[#F3F8FC] py-20 lg:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div
              id="lien-he"
              className="grid gap-10 lg:grid-cols-12 lg:items-start"
            >
              <div className="lg:col-span-5 space-y-5">
                <p className="text-xs font-extrabold tracking-[0.2em] text-[#004A98] uppercase">
                  {locale === "vi" ? "Địa điểm & Liên hệ" : "Venue & Contact"}
                </p>
                <h2 className="font-display text-3xl font-extrabold text-[#002B63] uppercase">
                  {settings.venueName || (locale === "vi" ? settings.cityVi : settings.cityEn)}
                </h2>

                <div className="space-y-3 text-sm text-[#354B66]">
                  <p className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0077CE]" />
                    <span>
                      <strong>{locale === "vi" ? "Địa chỉ: " : "Address: "}</strong>
                      {settings.venueAddress ||
                        (locale === "vi"
                          ? "Đang cập nhật địa điểm cụ thể tại TP. Hồ Chí Minh"
                          : "Specific venue in Ho Chi Minh City to be announced")}
                    </span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#00865E]" />
                    <span className="tabular-nums">
                      <strong>{locale === "vi" ? "Thời gian: " : "Schedule: "}</strong>
                      {settings.startTime} – {settings.endTime}, {formatVietnamDate(settings.eventDate)}
                    </span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#C99A42]" />
                    <span>
                      <strong>Hotline: </strong>
                      {settings.hotline || (locale === "vi" ? "Đang cập nhật" : "To be updated")}
                    </span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#004A98]" />
                    <span>
                      <strong>Email: </strong>
                      {settings.email || (locale === "vi" ? "Đang cập nhật" : "To be updated")}
                    </span>
                  </p>
                  {settings.parkingGuide && (
                    <p className="text-xs text-[#4B5E76]">
                      <strong>{locale === "vi" ? "Gửi xe: " : "Parking: "}</strong>
                      {settings.parkingGuide}
                    </p>
                  )}
                  {settings.transitGuide && (
                    <p className="text-xs text-[#4B5E76]">
                      <strong>{locale === "vi" ? "Di chuyển: " : "Transit: "}</strong>
                      {settings.transitGuide}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  {settings.mapsDirectionsUrl ? (
                    <a
                      href={settings.mapsDirectionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-[#002B63] px-5 text-xs font-bold text-white uppercase hover:bg-[#004A98]"
                    >
                      {locale === "vi" ? "Chỉ đường" : "Directions"}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="inline-flex h-11 items-center rounded-full border border-dashed border-[#A8C1DA] px-5 text-xs font-semibold text-[#4B5E76]">
                      {locale === "vi" ? "Bản đồ cập nhật khi chốt địa điểm" : "Map available once venue confirmed"}
                    </span>
                  )}
                  <Link
                    href="/dang-ky"
                    className="inline-flex h-11 items-center rounded-full border border-[#002B63]/20 bg-white px-5 text-xs font-bold text-[#002B63] uppercase hover:bg-[#F3F8FC]"
                  >
                    {locale === "vi" ? "Liên hệ Ban tổ chức" : "Contact Organizers"}
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7">
                {settings.mapsEmbedUrl ? (
                  <div className="overflow-hidden rounded-[24px] border border-[#D9E5F1] bg-white shadow-sm">
                    <iframe
                      src={settings.mapsEmbedUrl}
                      title="Bản đồ địa điểm tổ chức"
                      className="h-[340px] w-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </div>
                ) : (
                  <div className="flex h-[320px] flex-col items-center justify-center rounded-[24px] border border-dashed border-[#A8C1DA] bg-white p-8 text-center">
                    <MapPin className="h-12 w-12 text-[#0077CE]/45" strokeWidth={1.4} />
                    <h3 className="mt-4 font-display text-lg font-bold text-[#002B63]">
                      {locale === "vi"
                        ? "Bản đồ Google Maps sẽ tự động hiển thị tại đây"
                        : "Google Maps will appear once configured"}
                    </h3>
                    <p className="mt-2 max-w-md text-xs leading-relaxed text-[#4B5E76]">
                      {locale === "vi"
                        ? "Quản trị viên có thể cập nhật tên địa điểm, địa chỉ chính thức, hướng dẫn gửi xe và link nhúng bản đồ trong trang /admin."
                        : "Administrators can update official venue details and Google Maps embed URL inside /admin."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            FAQ ACCORDION
            ================================================================ */}
        <section className="bg-white py-20 lg:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center gsap-reveal">
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#0077CE] uppercase">
                FAQ
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-[#002B63] uppercase">
                {locale === "vi" ? "Câu hỏi thường gặp" : "Frequently Asked Questions"}
              </h2>
            </div>

            <div className="mt-10 divide-y divide-[#D9E5F1] border-y border-[#D9E5F1]">
              {faqs
                .filter((f) => f.visible)
                .map((f) => {
                  const open = openFaqId === f.id;
                  return (
                    <div key={f.id}>
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(open ? "" : f.id)}
                        className="flex w-full items-center justify-between gap-4 py-5 text-left cursor-pointer"
                        aria-expanded={open}
                      >
                        <span className="text-sm font-bold text-[#002B63] sm:text-base">
                          {locale === "vi" ? f.questionVi : f.questionEn}
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-5 w-5 shrink-0 text-[#0077CE] transition-transform duration-200",
                            open && "rotate-180"
                          )}
                        />
                      </button>
                      {open && (
                        <div className="pb-5 pr-8 text-sm leading-relaxed text-[#4B5E76]">
                          {locale === "vi" ? f.answerVi : f.answerEn}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} locale={locale} />

      {/* Mobile Floating CTA (shown once user scrolls down) */}
      {showTopBtn && (
        <div className="fixed right-4 bottom-4 left-4 z-30 flex items-center gap-2 sm:hidden no-print">
          <Link
            href="/dang-ky"
            className="flex h-12 flex-1 items-center justify-center rounded-full bg-[#002B63] text-xs font-extrabold tracking-wider text-white uppercase shadow-xl"
          >
            {locale === "vi" ? "Đăng ký tham dự" : "Register Now"}
          </Link>
        </div>
      )}

      {/* Back to Top */}
      {showTopBtn && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Lên đầu trang"
          className="fixed right-5 bottom-20 z-30 hidden h-11 w-11 items-center justify-center rounded-full border border-[#D9E5F1] bg-white text-[#002B63] shadow-lg transition-transform hover:-translate-y-0.5 sm:inline-flex sm:bottom-6 cursor-pointer no-print"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}

      {/* Session Detail Modal */}
      <Modal
        open={Boolean(selectedSession)}
        onClose={() => setSelectedSession(null)}
        title={
          selectedSession
            ? locale === "vi"
              ? selectedSession.titleVi
              : selectedSession.titleEn
            : ""
        }
        subtitle={
          selectedSession
            ? `${selectedSession.sessionCode} · ${selectedSession.timeStart} – ${selectedSession.timeEnd}`
            : ""
        }
      >
        {selectedSession && (
          <div className="space-y-4">
            {selectedSession.imageUrl && (
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-[#D9E5F1]">
                <Image
                  src={selectedSession.imageUrl}
                  alt={selectedSession.titleVi}
                  fill
                  className="object-cover"
                />
              </div>
            )}
            <p className="text-sm leading-relaxed text-[#354B66]">
              {locale === "vi"
                ? selectedSession.descriptionVi
                : selectedSession.descriptionEn}
            </p>
            {selectedSession.speakerNames.length > 0 && (
              <div className="rounded-xl bg-[#F3F8FC] p-3.5 text-xs">
                <strong className="text-[#002B63]">
                  {locale === "vi" ? "Diễn giả / Điều phối: " : "Speakers: "}
                </strong>
                {selectedSession.speakerNames.join(" · ")}
              </div>
            )}
            {selectedSession.suggestedTopics && (
              <div className="rounded-xl border border-[#D9E5F1] p-3.5 text-xs text-[#4B5E76]">
                <strong className="text-[#002B63]">
                  {locale === "vi" ? "Gợi ý chủ đề: " : "Suggested topics: "}
                </strong>
                {selectedSession.suggestedTopics}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href={buildGoogleCalendarUrl(settings, selectedSession)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#002B63] px-4 text-xs font-bold text-white"
              >
                Google Calendar
              </a>
              <a
                href={buildOutlookCalendarUrl(settings, selectedSession)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D9E5F1] px-4 text-xs font-bold text-[#002B63]"
              >
                Outlook
              </a>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadIcsFile(settings, selectedSession)}
              >
                Apple / .ICS
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Speaker Modal */}
      <Modal
        open={Boolean(selectedSpeaker)}
        onClose={() => setSelectedSpeaker(null)}
        title={
          selectedSpeaker
            ? `${selectedSpeaker.title} ${selectedSpeaker.fullName}`
            : ""
        }
        subtitle={
          selectedSpeaker
            ? `${locale === "vi" ? selectedSpeaker.roleVi : selectedSpeaker.roleEn} · ${locale === "vi" ? selectedSpeaker.organizationVi : selectedSpeaker.organizationEn}`
            : ""
        }
      >
        {selectedSpeaker && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-[#354B66]">
              {locale === "vi" ? selectedSpeaker.bioVi : selectedSpeaker.bioEn}
            </p>
            <div className="rounded-xl bg-[#F3F8FC] p-4">
              <p className="text-xs font-bold text-[#002B63] uppercase tracking-wider">
                {locale === "vi" ? "Các phiên tham gia" : "Assigned Sessions"}
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-[#354B66]">
                {selectedSpeaker.sessionRefs.map((sr) => (
                  <li key={sr} className="flex items-center gap-2">
                    <Handshake className="h-3.5 w-3.5 text-[#0077CE]" />
                    <span>{sr}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>

      {/* Honor Modal */}
      <Modal
        open={Boolean(selectedHonor)}
        onClose={() => setSelectedHonor(null)}
        title={
          selectedHonor
            ? locale === "vi"
              ? selectedHonor.titleVi
              : selectedHonor.titleEn
            : ""
        }
        subtitle={
          selectedHonor ? `Hạng mục ${selectedHonor.code} · Lễ tôn vinh 2026` : ""
        }
      >
        {selectedHonor && (
          <p className="text-sm leading-relaxed text-[#354B66]">
            {locale === "vi" ? selectedHonor.detailVi : selectedHonor.detailEn}
          </p>
        )}
      </Modal>

      {/* Intro Video Modal */}
      <Modal
        open={videoOpen}
        onClose={() => setVideoOpen(false)}
        title={locale === "vi" ? "Video giới thiệu diễn đàn" : "Forum Introduction Video"}
        size="lg"
      >
        {settings.introVideoUrl && (
          <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
            {settings.introVideoUrl.endsWith(".mp4") ? (
              <video src={settings.introVideoUrl} controls className="h-full w-full" />
            ) : (
              <iframe
                src={settings.introVideoUrl}
                title="Video giới thiệu REF 2027"
                className="h-full w-full border-0"
                allowFullScreen
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

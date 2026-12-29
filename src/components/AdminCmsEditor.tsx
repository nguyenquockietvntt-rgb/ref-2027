"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge, Button, Input, Select, Textarea } from "./ui/primitives";
import {
  PARTNER_TIER_LABELS,
  type AdminRole,
  type EventSettings,
  type FaqItem,
  type GalleryMedia,
  type HonorItem,
  type Locale,
  type Partner,
  type PartnerTier,
  type ProgramPillar,
  type ProgramSession,
  type Speaker,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type CmsSection =
  | "settings"
  | "sessions"
  | "speakers"
  | "partners"
  | "honors"
  | "media"
  | "faqs"
  | "backup";

const PILLAR_LABELS: Record<ProgramPillar, string> = {
  ceremony: "Khai mạc / Đón tiếp",
  digital: "Chuyển đổi số",
  honor: "Lễ tôn vinh",
  gala: "Gala Luncheon",
  green: "Chuyển đổi xanh",
  launch: "Hợp tác & Phát động",
};

const MEDIA_CATEGORIES: Array<{ value: GalleryMedia["category"]; label: string }> = [
  { value: "exhibition", label: "Triển lãm chuyển đổi kép" },
  { value: "digital", label: "Triển lãm số / Digital Twin" },
  { value: "heritage", label: "Không gian di sản" },
  { value: "b2b", label: "Kết nối giao thương B2B" },
  { value: "honor", label: "Lễ tôn vinh" },
  { value: "gala", label: "Gala Luncheon" },
  { value: "signing", label: "Ký kết hợp tác" },
  { value: "launch", label: "Ra mắt Hành trình 2027" },
];

function reorderList<T extends { sortOrder: number }>(
  list: T[],
  index: number,
  delta: -1 | 1
): T[] {
  const nextIndex = index + delta;
  if (nextIndex < 0 || nextIndex >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  copy.splice(nextIndex, 0, moved);
  return copy.map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
}

function ImageField({
  label,
  value,
  accept = "image/png,image/jpeg,image/webp,image/svg+xml",
  hint,
  onUpload,
  onChange,
}: {
  label: string;
  value: string;
  accept?: string;
  hint?: string;
  onUpload: (file: File) => Promise<string | null>;
  onChange: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-bold text-[#002B63]">{label}</label>
      <div className="flex items-start gap-3">
        <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D9E5F1] bg-[#F3F8FC]">
          {value && accept.includes("image") ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={value}
              alt={label}
              className="h-full w-full object-contain p-1"
            />
          ) : (
            <ImageIcon className="h-5 w-5 text-[#8FA2B7]" />
          )}
        </div>
        <div className="flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CBD9E7] bg-white px-3 text-[11px] font-bold text-[#002B63] hover:bg-[#F3F8FC] cursor-pointer">
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Tải tệp lên
              <input
                type="file"
                accept={accept}
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  setUploading(true);
                  try {
                    const url = await onUpload(f);
                    if (url) onChange(url);
                  } finally {
                    setUploading(false);
                  }
                }}
              />
            </label>
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                Gỡ
              </button>
            )}
          </div>
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={hint || "Hoặc dán URL trực tiếp (/images/... hoặc https://...)"}
            className="h-9 text-[11px]"
          />
        </div>
      </div>
    </div>
  );
}

function LangToggle({
  lang,
  onChange,
}: {
  lang: Locale;
  onChange: (l: Locale) => void;
}) {
  return (
    <div className="inline-flex items-center rounded-full border border-[#D9E5F1] bg-[#F3F8FC] p-0.5 text-[11px] font-bold">
      <button
        type="button"
        onClick={() => onChange("vi")}
        className={cn(
          "rounded-full px-3 py-1 transition-colors cursor-pointer",
          lang === "vi" ? "bg-[#002B63] text-white" : "text-[#4B5E76]"
        )}
      >
        Tiếng Việt (VN)
      </button>
      <button
        type="button"
        onClick={() => onChange("en")}
        className={cn(
          "rounded-full px-3 py-1 transition-colors cursor-pointer",
          lang === "en" ? "bg-[#002B63] text-white" : "text-[#4B5E76]"
        )}
      >
        English (EN)
      </button>
    </div>
  );
}

export function AdminCmsEditor({
  userRole,
  settings,
  setSettings,
  sessions,
  setSessions,
  speakers,
  setSpeakers,
  partners,
  setPartners,
  honors,
  setHonors,
  media,
  setMedia,
  faqs,
  setFaqs,
  savingCms,
  onSaveTarget,
  onUploadFile,
  onNotify,
  onReload,
}: {
  userRole: AdminRole;
  settings: EventSettings;
  setSettings: (s: EventSettings) => void;
  sessions: ProgramSession[];
  setSessions: (s: ProgramSession[]) => void;
  speakers: Speaker[];
  setSpeakers: (s: Speaker[]) => void;
  partners: Partner[];
  setPartners: (p: Partner[]) => void;
  honors: HonorItem[];
  setHonors: (h: HonorItem[]) => void;
  media: GalleryMedia[];
  setMedia: (m: GalleryMedia[]) => void;
  faqs: FaqItem[];
  setFaqs: (f: FaqItem[]) => void;
  savingCms: boolean;
  onSaveTarget: (target: string, data: unknown) => Promise<void>;
  onUploadFile: (file: File) => Promise<string | null>;
  onNotify: (msg: string) => void;
  onReload: () => Promise<void>;
}) {
  const [cmsSection, setCmsSection] = useState<CmsSection>("settings");
  const [lang, setLang] = useState<Locale>("vi");
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(
    sessions[0]?.id || null
  );
  const canEditSettings = userRole === "super_admin" || userRole === "organizer";
  const canEditCms = canEditSettings || userRole === "media";

  const navItems: Array<{ id: CmsSection; label: string }> = [
    { id: "settings", label: "Sự kiện, Địa điểm & Email" },
    { id: "sessions", label: `Chương trình (${sessions.length})` },
    { id: "speakers", label: `Diễn giả (${speakers.length})` },
    { id: "partners", label: `Đối tác & Nhà tài trợ (${partners.length})` },
    { id: "honors", label: `Hiện vật Tôn vinh (${honors.length})` },
    { id: "media", label: `Không gian Bento (${media.length})` },
    { id: "faqs", label: `Câu hỏi FAQ (${faqs.length})` },
    { id: "backup", label: "Sao lưu & Khôi phục" },
  ];

  const handleAddSession = () => {
    const newId = `s-custom-${Date.now()}`;
    const next: ProgramSession = {
      id: newId,
      blockCode: "02",
      blockTitleVi: "Chuyển đổi số",
      blockTitleEn: "Digital Transformation",
      blockTimeRange: "09:25 – 11:15",
      sessionCode: `PHIÊN ${String(sessions.length + 1).padStart(2, "0")}`,
      typeLabelVi: "Chuyên đề",
      typeLabelEn: "Session",
      titleVi: "Phiên chuyên đề mới",
      titleEn: "New Session",
      descriptionVi: "Mô tả ngắn nội dung phiên.",
      descriptionEn: "Short session description.",
      timeStart: "10:00",
      timeEnd: "10:15",
      period: "morning",
      pillar: "digital",
      isPanel: false,
      speakerNames: [],
      capacity: 400,
      sortOrder: sessions.length + 1,
    };
    setSessions([...sessions, next]);
    setExpandedSessionId(newId);
  };

  const handleAddSpeaker = () => {
    const sp: Speaker = {
      id: `sp-${Date.now()}`,
      title: "TS.",
      fullName: "Diễn giả mới",
      roleVi: "Chức vụ",
      roleEn: "Role",
      organizationVi: "Đơn vị công tác",
      organizationEn: "Organization",
      topicVi: "Chủ đề tham luận",
      topicEn: "Topic",
      bioVi: "Hồ sơ tiểu sử đang cập nhật.",
      bioEn: "Bio pending update.",
      photoUrl: "",
      sessionRefs: [],
      isTentative: true,
      sortOrder: speakers.length + 1,
    };
    setSpeakers([...speakers, sp]);
  };

  const handleAddPartner = () => {
    setPartners([
      ...partners,
      {
        id: `pt-${Date.now()}`,
        name: "Đơn vị mới",
        tier: "strategic_partner",
        logoUrl: "",
        websiteUrl: "",
        scale: "md",
        sortOrder: partners.length + 1,
        visible: true,
      },
    ]);
  };

  const handleAddHonor = () => {
    const num = String(honors.length + 1).padStart(2, "0");
    setHonors([
      ...honors,
      {
        id: `hn-${Date.now()}`,
        code: num,
        titleVi: "Hạng mục tôn vinh mới",
        titleEn: "New Award Category",
        summaryVi: "Tóm tắt ngắn gọn.",
        summaryEn: "Short summary.",
        detailVi: "Mô tả chi tiết hiển thị trong hộp thoại.",
        detailEn: "Detailed description shown in modal.",
        imageUrl: "",
        sortOrder: honors.length + 1,
      },
    ]);
  };

  const handleAddMedia = () => {
    setMedia([
      ...media,
      {
        id: `m-${Date.now()}`,
        titleVi: "Không gian trải nghiệm mới",
        titleEn: "New Experience Space",
        subtitleVi: "Mô tả ngắn",
        subtitleEn: "Short subtitle",
        imageUrl: "/images/summit-hall-overview.webp",
        category: "exhibition",
        sortOrder: media.length + 1,
      },
    ]);
  };

  const handleAddFaq = () => {
    setFaqs([
      ...faqs,
      {
        id: `faq-${Date.now()}`,
        questionVi: "Câu hỏi mới?",
        questionEn: "New question?",
        answerVi: "Nội dung trả lời đang được cập nhật.",
        answerEn: "Answer is being updated.",
        sortOrder: faqs.length + 1,
        visible: true,
      },
    ]);
  };

  if (!canEditCms) {
    return (
      <div className="rounded-2xl border border-[#D9E5F1] bg-white p-8 text-center text-sm text-[#4B5E76]">
        Vai trò <strong>{userRole}</strong> không có quyền chỉnh sửa nội dung CMS. Vui lòng đăng nhập tài khoản <strong>Super Admin</strong>, <strong>Ban tổ chức</strong> hoặc <strong>Truyền thông</strong>.
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <aside className="space-y-1.5 lg:col-span-3">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCmsSection(item.id)}
            className={cn(
              "flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-left text-xs font-bold transition-colors cursor-pointer",
              cmsSection === item.id
                ? "bg-[#002B63] text-white"
                : "bg-white text-[#354B66] hover:bg-[#E7F0FA]"
            )}
          >
            <span>{item.label}</span>
          </button>
        ))}
        <div className="pt-3 space-y-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#D9E5F1] bg-white px-4 py-2.5 text-xs font-bold text-[#004A98] hover:bg-[#F3F8FC]"
          >
            Xem trang công khai
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <p className="px-1 text-[11px] leading-relaxed text-[#647991]">
            Mọi thay đổi chỉ có hiệu lực sau khi bấm nút <strong>Lưu</strong> của từng mục.
          </p>
        </div>
      </aside>

      <div className="rounded-2xl border border-[#D9E5F1] bg-white p-5 sm:p-6 lg:col-span-9">
        {/* =================== 1. SETTINGS =================== */}
        {cmsSection === "settings" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF3F8] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#002B63]">
                  Cấu hình sự kiện, địa điểm, giao diện &amp; email
                </h3>
                <p className="text-xs text-[#4B5E76]">
                  Chỉnh cả nội dung Tiếng Việt (VN) và Tiếng Anh (EN) bằng nút chuyển ngôn ngữ bên phải.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <LangToggle lang={lang} onChange={setLang} />
                <Button
                  size="sm"
                  disabled={savingCms || !canEditSettings}
                  onClick={() => onSaveTarget("settings", settings)}
                >
                  {savingCms && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Lưu cấu hình
                </Button>
              </div>
            </div>

            {!canEditSettings && (
              <p className="rounded-xl bg-[#FFFAEB] p-3 text-xs text-[#7B560E]">
                Vai trò Truyền thông chỉ có thể xem cấu hình hệ thống; hãy dùng các tab Diễn giả, Đối tác, Tôn vinh, Bento hoặc FAQ.
              </p>
            )}

            {/* Text & Bilingual Headlines */}
            <div className="space-y-3">
              <p className="text-[11px] font-extrabold tracking-wider text-[#0077CE] uppercase">
                Nội dung tiêu đề &amp; thông điệp ({lang.toUpperCase()})
              </p>
              <div className="grid gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <label className="mb-1 block font-bold">Tên sự kiện</label>
                  <Input
                    value={lang === "vi" ? settings.eventTitleVi : settings.eventTitleEn}
                    onChange={(e) =>
                      setSettings(
                        lang === "vi"
                          ? { ...settings, eventTitleVi: e.target.value }
                          : { ...settings, eventTitleEn: e.target.value }
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Chủ đề chính (Hero)</label>
                  <Input
                    value={lang === "vi" ? settings.themeVi : settings.themeEn}
                    onChange={(e) =>
                      setSettings(
                        lang === "vi"
                          ? { ...settings, themeVi: e.target.value }
                          : { ...settings, themeEn: e.target.value }
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Nhãn chương trình chuyển đổi kép</label>
                  <Input
                    value={lang === "vi" ? settings.dualLabelVi : settings.dualLabelEn}
                    onChange={(e) =>
                      setSettings(
                        lang === "vi"
                          ? { ...settings, dualLabelVi: e.target.value }
                          : { ...settings, dualLabelEn: e.target.value }
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Khẩu hiệu</label>
                  <Input
                    value={lang === "vi" ? settings.sloganVi : settings.sloganEn}
                    onChange={(e) =>
                      setSettings(
                        lang === "vi"
                          ? { ...settings, sloganVi: e.target.value }
                          : { ...settings, sloganEn: e.target.value }
                      )
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold">Thông điệp ngắn (Hero)</label>
                  <Textarea
                    value={lang === "vi" ? settings.messageVi : settings.messageEn}
                    onChange={(e) =>
                      setSettings(
                        lang === "vi"
                          ? { ...settings, messageVi: e.target.value }
                          : { ...settings, messageEn: e.target.value }
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Thông điệp kết (Footer)</label>
                  <Input
                    value={lang === "vi" ? settings.closingMottoVi : settings.closingMottoEn}
                    onChange={(e) =>
                      setSettings(
                        lang === "vi"
                          ? { ...settings, closingMottoVi: e.target.value }
                          : { ...settings, closingMottoEn: e.target.value }
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Đơn vị tổ chức</label>
                  <Input
                    value={settings.organizerName}
                    onChange={(e) =>
                      setSettings({ ...settings, organizerName: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Schedule & Venue */}
            <div className="space-y-3 border-t border-[#EEF3F8] pt-5">
              <p className="text-[11px] font-extrabold tracking-wider text-[#0077CE] uppercase">
                Thời gian, địa điểm &amp; liên hệ
              </p>
              <div className="grid gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <label className="mb-1 block font-bold">Ngày tổ chức</label>
                  <Input
                    type="date"
                    value={settings.eventDate}
                    onChange={(e) =>
                      setSettings({ ...settings, eventDate: e.target.value })
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-bold">Giờ bắt đầu</label>
                    <Input
                      value={settings.startTime}
                      onChange={(e) =>
                        setSettings({ ...settings, startTime: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold">Giờ kết thúc</label>
                    <Input
                      value={settings.endTime}
                      onChange={(e) =>
                        setSettings({ ...settings, endTime: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-bold">Thành phố ({lang.toUpperCase()})</label>
                  <Input
                    value={lang === "vi" ? settings.cityVi : settings.cityEn}
                    onChange={(e) =>
                      setSettings(
                        lang === "vi"
                          ? { ...settings, cityVi: e.target.value }
                          : { ...settings, cityEn: e.target.value }
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Tên địa điểm chính thức</label>
                  <Input
                    value={settings.venueName}
                    placeholder="Để trống sẽ hiển thị TP. Hồ Chí Minh"
                    onChange={(e) =>
                      setSettings({ ...settings, venueName: e.target.value })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold">Địa chỉ chi tiết</label>
                  <Input
                    value={settings.venueAddress}
                    onChange={(e) =>
                      setSettings({ ...settings, venueAddress: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Link nhúng Google Maps (embed URL)</label>
                  <Input
                    value={settings.mapsEmbedUrl}
                    placeholder="https://www.google.com/maps/embed?..."
                    onChange={(e) =>
                      setSettings({ ...settings, mapsEmbedUrl: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Link chỉ đường</label>
                  <Input
                    value={settings.mapsDirectionsUrl}
                    placeholder="https://maps.google.com/..."
                    onChange={(e) =>
                      setSettings({ ...settings, mapsDirectionsUrl: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Hướng dẫn gửi xe</label>
                  <Input
                    value={settings.parkingGuide}
                    onChange={(e) =>
                      setSettings({ ...settings, parkingGuide: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Hướng dẫn di chuyển</label>
                  <Input
                    value={settings.transitGuide}
                    onChange={(e) =>
                      setSettings({ ...settings, transitGuide: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Hotline BTC</label>
                  <Input
                    value={settings.hotline}
                    placeholder="Để trống sẽ hiển thị Đang cập nhật"
                    onChange={(e) =>
                      setSettings({ ...settings, hotline: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Email BTC</label>
                  <Input
                    value={settings.email}
                    placeholder="Để trống sẽ hiển thị Đang cập nhật"
                    onChange={(e) =>
                      setSettings({ ...settings, email: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Zalo URL</label>
                  <Input
                    value={settings.zaloUrl}
                    placeholder="https://zalo.me/..."
                    onChange={(e) =>
                      setSettings({ ...settings, zaloUrl: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Facebook URL</label>
                  <Input
                    value={settings.facebookUrl}
                    placeholder="https://facebook.com/..."
                    onChange={(e) =>
                      setSettings({ ...settings, facebookUrl: e.target.value })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold">Website chính thức</label>
                  <Input
                    value={settings.websiteUrl}
                    placeholder="https://www.dangky.diendankinhtekyluc.vn"
                    onChange={(e) =>
                      setSettings({ ...settings, websiteUrl: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Brand Assets */}
            <div className="space-y-3 border-t border-[#EEF3F8] pt-5">
              <p className="text-[11px] font-extrabold tracking-wider text-[#0077CE] uppercase">
                Hình ảnh thương hiệu, Video &amp; PDF
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <ImageField
                  label="Logo Diễn đàn"
                  value={settings.logoUrl}
                  onUpload={onUploadFile}
                  onChange={(url) => setSettings({ ...settings, logoUrl: url })}
                />
                <ImageField
                  label="Banner Hero chính"
                  value={settings.heroImageUrl}
                  accept="image/png,image/jpeg,image/webp"
                  onUpload={onUploadFile}
                  onChange={(url) => setSettings({ ...settings, heroImageUrl: url })}
                />
                <div className="text-xs space-y-1.5">
                  <label className="block text-[11px] font-bold text-[#002B63]">
                    URL Video giới thiệu (MP4 / YouTube Embed)
                  </label>
                  <Input
                    value={settings.introVideoUrl}
                    placeholder="https://www.youtube.com/embed/... hoặc /uploads/..."
                    onChange={(e) =>
                      setSettings({ ...settings, introVideoUrl: e.target.value })
                    }
                  />
                </div>
                <ImageField
                  label="PDF Chương trình chính thức (tùy chọn)"
                  value={settings.programPdfUrl}
                  accept="application/pdf"
                  hint="Để trống sẽ dùng bản in tự động /chuong-trinh-pdf"
                  onUpload={onUploadFile}
                  onChange={(url) => setSettings({ ...settings, programPdfUrl: url })}
                />
              </div>
            </div>

            {/* Capacity & Email Templates */}
            <div className="space-y-3 border-t border-[#EEF3F8] pt-5">
              <p className="text-[11px] font-extrabold tracking-wider text-[#0077CE] uppercase">
                Giới hạn đăng ký, cổng đăng ký &amp; mẫu email
              </p>
              <div className="grid gap-4 sm:grid-cols-4 text-xs">
                <div>
                  <label className="mb-1 block font-bold">Cả ngày</label>
                  <Input
                    type="number"
                    min={0}
                    value={settings.capacityFullDay}
                    onChange={(e) =>
                      setSettings({ ...settings, capacityFullDay: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Buổi sáng</label>
                  <Input
                    type="number"
                    min={0}
                    value={settings.capacityMorning}
                    onChange={(e) =>
                      setSettings({ ...settings, capacityMorning: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Buổi chiều</label>
                  <Input
                    type="number"
                    min={0}
                    value={settings.capacityAfternoon}
                    onChange={(e) =>
                      setSettings({ ...settings, capacityAfternoon: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Gala Luncheon</label>
                  <Input
                    type="number"
                    min={0}
                    value={settings.capacityGala}
                    onChange={(e) =>
                      setSettings({ ...settings, capacityGala: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 text-xs">
                <div className="flex flex-col justify-center gap-2 rounded-xl bg-[#F3F8FC] p-3.5">
                  <label className="flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.registrationOpen}
                      onChange={(e) =>
                        setSettings({ ...settings, registrationOpen: e.target.checked })
                      }
                    />
                    Mở cổng đăng ký tham dự
                  </label>
                  <label className="flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.autoApprove}
                      onChange={(e) =>
                        setSettings({ ...settings, autoApprove: e.target.checked })
                      }
                    />
                    Tự động phê duyệt &amp; cấp vé QR ngay
                  </label>
                </div>
                <div>
                  <label className="mb-1 block font-bold">Thời hạn lưu trữ dữ liệu (ngày)</label>
                  <Input
                    type="number"
                    min={30}
                    value={settings.retentionDays}
                    onChange={(e) =>
                      setSettings({ ...settings, retentionDays: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Tiêu đề email tiếp nhận (hỗ trợ {"{{code}}"})</label>
                  <Input
                    value={settings.emailSubjectPending}
                    onChange={(e) =>
                      setSettings({ ...settings, emailSubjectPending: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Tiêu đề email đã duyệt (hỗ trợ {"{{code}}"})</label>
                  <Input
                    value={settings.emailSubjectApproved}
                    onChange={(e) =>
                      setSettings({ ...settings, emailSubjectApproved: e.target.value })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold">Ghi chú chân email</label>
                  <Textarea
                    value={settings.emailFooterNote}
                    onChange={(e) =>
                      setSettings({ ...settings, emailFooterNote: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =================== 2. SESSIONS (CHƯƠNG TRÌNH) =================== */}
        {cmsSection === "sessions" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF3F8] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#002B63]">
                  Quản lý Chương trình / Lịch trình từng phiên
                </h3>
                <p className="text-xs text-[#4B5E76]">
                  Bấm vào từng dòng để mở biểu mẫu chỉnh sửa giờ, diễn giả, mô tả, hình ảnh và thứ tự.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <LangToggle lang={lang} onChange={setLang} />
                <Button variant="outline" size="sm" onClick={handleAddSession}>
                  <Plus className="h-3.5 w-3.5" /> Thêm phiên
                </Button>
                <Button
                  size="sm"
                  disabled={savingCms}
                  onClick={() => onSaveTarget("sessions", sessions)}
                >
                  {savingCms && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Lưu chương trình
                </Button>
              </div>
            </div>

            <div className="space-y-2.5">
              {sessions.map((s, idx) => {
                const open = expandedSessionId === s.id;
                const update = (patch: Partial<ProgramSession>) => {
                  const next = [...sessions];
                  next[idx] = { ...s, ...patch };
                  setSessions(next);
                };
                return (
                  <div
                    key={s.id}
                    className="overflow-hidden rounded-xl border border-[#D9E5F1] bg-white"
                  >
                    <div className="flex items-center gap-2 bg-[#F8FBFE] px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => setExpandedSessionId(open ? null : s.id)}
                        className="flex flex-1 items-center gap-2.5 text-left cursor-pointer"
                      >
                        {open ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-[#004A98]" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-[#647991]" />
                        )}
                        <span className="tabular-nums text-[11px] font-bold text-[#004A98] shrink-0">
                          {s.timeStart} – {s.timeEnd}
                        </span>
                        <Badge
                          variant={
                            s.pillar === "green"
                              ? "green"
                              : s.pillar === "honor"
                              ? "gold"
                              : s.pillar === "gala"
                              ? "navy"
                              : "blue"
                          }
                        >
                          {s.sessionCode}
                        </Badge>
                        <span className="truncate text-xs font-bold text-[#002B63]">
                          {lang === "vi" ? s.titleVi : s.titleEn}
                        </span>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => setSessions(reorderList(sessions, idx, -1))}
                          className="flex h-7 w-7 items-center justify-center rounded border border-[#D9E5F1] bg-white text-[#354B66] disabled:opacity-35 cursor-pointer"
                          title="Di chuyển lên"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sessions.length - 1}
                          onClick={() => setSessions(reorderList(sessions, idx, 1))}
                          className="flex h-7 w-7 items-center justify-center rounded border border-[#D9E5F1] bg-white text-[#354B66] disabled:opacity-35 cursor-pointer"
                          title="Di chuyển xuống"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!confirm(`Xóa phiên "${s.titleVi}"?`)) return;
                            setSessions(sessions.filter((x) => x.id !== s.id));
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                          title="Xóa phiên"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {open && (
                      <div className="grid gap-3 border-t border-[#E5EEF6] p-4 sm:grid-cols-3 text-xs">
                        <div>
                          <label className="mb-1 block font-bold">Mã hợp phần (01–06)</label>
                          <Input
                            value={s.blockCode}
                            placeholder="Để trống cho Đón tiếp"
                            onChange={(e) => update({ blockCode: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-bold">
                            Tên hợp phần ({lang.toUpperCase()})
                          </label>
                          <Input
                            value={lang === "vi" ? s.blockTitleVi : s.blockTitleEn}
                            onChange={(e) =>
                              update(
                                lang === "vi"
                                  ? { blockTitleVi: e.target.value }
                                  : { blockTitleEn: e.target.value }
                              )
                            }
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-bold">Khung giờ hợp phần</label>
                          <Input
                            value={s.blockTimeRange}
                            placeholder="09:25 – 11:15"
                            onChange={(e) => update({ blockTimeRange: e.target.value })}
                          />
                        </div>

                        <div>
                          <label className="mb-1 block font-bold">Mã phiên</label>
                          <Input
                            value={s.sessionCode}
                            onChange={(e) => update({ sessionCode: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-bold">
                            Nhãn loại phiên ({lang.toUpperCase()})
                          </label>
                          <Input
                            value={lang === "vi" ? s.typeLabelVi : s.typeLabelEn}
                            onChange={(e) =>
                              update(
                                lang === "vi"
                                  ? { typeLabelVi: e.target.value }
                                  : { typeLabelEn: e.target.value }
                              )
                            }
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-1 block font-bold">Bắt đầu</label>
                            <Input
                              value={s.timeStart}
                              placeholder="09:25"
                              onChange={(e) => update({ timeStart: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-bold">Kết thúc</label>
                            <Input
                              value={s.timeEnd}
                              placeholder="09:35"
                              onChange={(e) => update({ timeEnd: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-1 block font-bold">
                            Tiêu đề phiên ({lang.toUpperCase()})
                          </label>
                          <Input
                            value={lang === "vi" ? s.titleVi : s.titleEn}
                            onChange={(e) =>
                              update(
                                lang === "vi"
                                  ? { titleVi: e.target.value }
                                  : { titleEn: e.target.value }
                              )
                            }
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-bold">Sức chứa</label>
                          <Input
                            type="number"
                            min={0}
                            value={s.capacity}
                            onChange={(e) =>
                              update({ capacity: Number(e.target.value) })
                            }
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="mb-1 block font-bold">
                            Mô tả nội dung ({lang.toUpperCase()})
                          </label>
                          <Textarea
                            value={lang === "vi" ? s.descriptionVi : s.descriptionEn}
                            onChange={(e) =>
                              update(
                                lang === "vi"
                                  ? { descriptionVi: e.target.value }
                                  : { descriptionEn: e.target.value }
                              )
                            }
                          />
                        </div>

                        <div>
                          <label className="mb-1 block font-bold">Buổi</label>
                          <Select
                            value={s.period}
                            onChange={(e) =>
                              update({ period: e.target.value as ProgramSession["period"] })
                            }
                          >
                            <option value="morning">Buổi sáng</option>
                            <option value="noon">Buổi trưa / Gala</option>
                            <option value="afternoon">Buổi chiều</option>
                          </Select>
                        </div>
                        <div>
                          <label className="mb-1 block font-bold">Trụ cột màu sắc</label>
                          <Select
                            value={s.pillar}
                            onChange={(e) =>
                              update({ pillar: e.target.value as ProgramPillar })
                            }
                          >
                            {Object.entries(PILLAR_LABELS).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div className="flex flex-col justify-center gap-1.5 rounded-xl bg-[#F3F8FC] px-3 py-2">
                          <label className="flex items-center gap-2 font-bold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={s.isPanel}
                              onChange={(e) => update({ isPanel: e.target.checked })}
                            />
                            Là phiên Tọa đàm
                          </label>
                          <label className="flex items-center gap-2 font-bold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(s.isProposed)}
                              onChange={(e) => update({ isProposed: e.target.checked })}
                            />
                            Đánh dấu Dự kiến
                          </label>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-1 block font-bold">
                            Diễn giả (cách nhau bởi dấu phẩy)
                          </label>
                          <Input
                            value={s.speakerNames.join(", ")}
                            placeholder="TS. Dương Duy Lâm Viên, KTS. Phan Văn Thìn Thọ"
                            onChange={(e) =>
                              update({
                                speakerNames: e.target.value
                                  .split(",")
                                  .map((x) => x.trim())
                                  .filter(Boolean),
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-bold">Điều phối (Tọa đàm)</label>
                          <Input
                            value={s.moderator || ""}
                            onChange={(e) => update({ moderator: e.target.value })}
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="mb-1 block font-bold">
                            Gợi ý chủ đề (tùy chọn cho tham luận doanh nghiệp)
                          </label>
                          <Input
                            value={s.suggestedTopics || ""}
                            onChange={(e) => update({ suggestedTopics: e.target.value })}
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <ImageField
                            label="Ảnh minh họa phiên (modal chi tiết)"
                            value={s.imageUrl || ""}
                            accept="image/png,image/jpeg,image/webp"
                            onUpload={onUploadFile}
                            onChange={(url) => update({ imageUrl: url })}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =================== 3. SPEAKERS =================== */}
        {cmsSection === "speakers" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF3F8] pb-4">
              <h3 className="text-lg font-bold text-[#002B63]">
                Quản lý Diễn giả &amp; Ảnh chân dung
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <LangToggle lang={lang} onChange={setLang} />
                <Button variant="outline" size="sm" onClick={handleAddSpeaker}>
                  <Plus className="h-3.5 w-3.5" /> Thêm diễn giả
                </Button>
                <Button
                  size="sm"
                  disabled={savingCms}
                  onClick={() => onSaveTarget("speakers", speakers)}
                >
                  {savingCms && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Lưu diễn giả
                </Button>
              </div>
            </div>

            {speakers.map((sp, idx) => {
              const update = (patch: Partial<Speaker>) => {
                const next = [...speakers];
                next[idx] = { ...sp, ...patch };
                setSpeakers(next);
              };
              return (
                <div
                  key={sp.id}
                  className="space-y-3 rounded-xl border border-[#D9E5F1] p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#EEF3F8] pb-2.5">
                    <span className="font-bold text-[#002B63]">
                      #{idx + 1} · {sp.title} {sp.fullName}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => setSpeakers(reorderList(speakers, idx, -1))}
                        className="flex h-7 w-7 items-center justify-center rounded border border-[#D9E5F1] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === speakers.length - 1}
                        onClick={() => setSpeakers(reorderList(speakers, idx, 1))}
                        className="flex h-7 w-7 items-center justify-center rounded border border-[#D9E5F1] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSpeakers(speakers.filter((x) => x.id !== sp.id))}
                        className="flex h-7 w-7 items-center justify-center rounded text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold">Học hàm, học vị</label>
                      <Input
                        value={sp.title}
                        onChange={(e) => update({ title: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Họ và tên</label>
                      <Input
                        value={sp.fullName}
                        onChange={(e) => update({ fullName: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Chức vụ ({lang.toUpperCase()})</label>
                      <Input
                        value={lang === "vi" ? sp.roleVi : sp.roleEn}
                        onChange={(e) =>
                          update(
                            lang === "vi"
                              ? { roleVi: e.target.value }
                              : { roleEn: e.target.value }
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Đơn vị ({lang.toUpperCase()})</label>
                      <Input
                        value={lang === "vi" ? sp.organizationVi : sp.organizationEn}
                        onChange={(e) =>
                          update(
                            lang === "vi"
                              ? { organizationVi: e.target.value }
                              : { organizationEn: e.target.value }
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block font-bold">Chủ đề tham luận ({lang.toUpperCase()})</label>
                      <Input
                        value={lang === "vi" ? sp.topicVi : sp.topicEn}
                        onChange={(e) =>
                          update(
                            lang === "vi"
                              ? { topicVi: e.target.value }
                              : { topicEn: e.target.value }
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <ImageField
                        label="Ảnh chân dung thật (để trống sẽ hiển thị silhouette)"
                        value={sp.photoUrl}
                        accept="image/png,image/jpeg,image/webp"
                        onUpload={onUploadFile}
                        onChange={(url) => update({ photoUrl: url })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block font-bold">Tiểu sử ({lang.toUpperCase()})</label>
                      <Textarea
                        value={lang === "vi" ? sp.bioVi : sp.bioEn}
                        onChange={(e) =>
                          update(
                            lang === "vi"
                              ? { bioVi: e.target.value }
                              : { bioEn: e.target.value }
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block font-bold">
                        Các phiên tham gia (mỗi dòng 1 phiên)
                      </label>
                      <Textarea
                        className="min-h-[68px]"
                        value={sp.sessionRefs.join("\n")}
                        onChange={(e) =>
                          update({
                            sessionRefs: e.target.value
                              .split("\n")
                              .map((x) => x.trim())
                              .filter(Boolean),
                          })
                        }
                      />
                    </div>
                    <div className="flex flex-wrap gap-5 sm:col-span-2">
                      <label className="flex items-center gap-2 font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(sp.isTentative)}
                          onChange={(e) => update({ isTentative: e.target.checked })}
                        />
                        Đánh dấu Dự kiến
                      </label>
                      <label className="flex items-center gap-2 font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(sp.isGroupPlaceholder)}
                          onChange={(e) =>
                            update({ isGroupPlaceholder: e.target.checked })
                          }
                        />
                        Thẻ nhóm đại diện (viền nét đứt)
                      </label>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* =================== 4. PARTNERS =================== */}
        {cmsSection === "partners" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF3F8] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#002B63]">
                  Đơn vị tổ chức, Đối tác &amp; Nhà tài trợ
                </h3>
                <p className="text-xs text-[#4B5E76]">
                  Các nhóm chưa có đơn vị hiển thị sẽ tự động ẩn trên trang chủ.
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleAddPartner}>
                  <Plus className="h-3.5 w-3.5" /> Thêm đơn vị
                </Button>
                <Button
                  size="sm"
                  disabled={savingCms}
                  onClick={() => onSaveTarget("partners", partners)}
                >
                  {savingCms && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Lưu đối tác
                </Button>
              </div>
            </div>

            {partners.map((pt, idx) => {
              const update = (patch: Partial<Partner>) => {
                const next = [...partners];
                next[idx] = { ...pt, ...patch };
                setPartners(next);
              };
              return (
                <div
                  key={pt.id}
                  className="space-y-3 rounded-xl border border-[#D9E5F1] p-4 text-xs"
                >
                  <div className="grid gap-3 sm:grid-cols-4 items-end">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block font-bold">Tên đơn vị</label>
                      <Input
                        value={pt.name}
                        onChange={(e) => update({ name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Cấp độ nhóm</label>
                      <Select
                        value={pt.tier}
                        onChange={(e) =>
                          update({ tier: e.target.value as PartnerTier })
                        }
                      >
                        {Object.entries(PARTNER_TIER_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.vi}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Kích thước</label>
                      <Select
                        value={pt.scale}
                        onChange={(e) =>
                          update({ scale: e.target.value as Partner["scale"] })
                        }
                      >
                        <option value="sm">Nhỏ</option>
                        <option value="md">Vừa</option>
                        <option value="lg">Lớn</option>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 items-center">
                    <ImageField
                      label="Logo đơn vị"
                      value={pt.logoUrl}
                      onUpload={onUploadFile}
                      onChange={(url) => update({ logoUrl: url })}
                    />
                    <div className="space-y-2">
                      <div>
                        <label className="mb-1 block font-bold">Website liên kết</label>
                        <Input
                          value={pt.websiteUrl}
                          placeholder="https://..."
                          onChange={(e) => update({ websiteUrl: e.target.value })}
                        />
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <label className="flex items-center gap-2 font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pt.visible}
                            onChange={(e) => update({ visible: e.target.checked })}
                          />
                          Hiển thị trên trang chủ
                        </label>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => setPartners(reorderList(partners, idx, -1))}
                            className="flex h-7 w-7 items-center justify-center rounded border border-[#D9E5F1] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === partners.length - 1}
                            onClick={() => setPartners(reorderList(partners, idx, 1))}
                            className="flex h-7 w-7 items-center justify-center rounded border border-[#D9E5F1] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPartners(partners.filter((x) => x.id !== pt.id))}
                            className="flex h-7 px-2 items-center gap-1 rounded text-[#B42318] font-bold hover:bg-[#FEF3F2] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Xóa
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* =================== 5. HONORS =================== */}
        {cmsSection === "honors" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF3F8] pb-4">
              <h3 className="text-lg font-bold text-[#002B63]">
                Hiện vật Tôn vinh Kỷ lục
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <LangToggle lang={lang} onChange={setLang} />
                <Button variant="outline" size="sm" onClick={handleAddHonor}>
                  <Plus className="h-3.5 w-3.5" /> Thêm hạng mục
                </Button>
                <Button
                  size="sm"
                  disabled={savingCms}
                  onClick={() => onSaveTarget("honors", honors)}
                >
                  {savingCms && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Lưu hạng mục
                </Button>
              </div>
            </div>

            {honors.map((hn, idx) => {
              const update = (patch: Partial<HonorItem>) => {
                const next = [...honors];
                next[idx] = { ...hn, ...patch };
                setHonors(next);
              };
              return (
                <div
                  key={hn.id}
                  className="grid gap-3 rounded-xl border border-[#D9E5F1] p-4 sm:grid-cols-4 text-xs"
                >
                  <div>
                    <label className="mb-1 block font-bold">Số thứ tự</label>
                    <Input
                      value={hn.code}
                      onChange={(e) => update({ code: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-bold">Tên hạng mục ({lang.toUpperCase()})</label>
                    <Input
                      value={lang === "vi" ? hn.titleVi : hn.titleEn}
                      onChange={(e) =>
                        update(
                          lang === "vi"
                            ? { titleVi: e.target.value }
                            : { titleEn: e.target.value }
                        )
                      }
                    />
                  </div>
                  <div className="flex items-end justify-end gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => setHonors(reorderList(honors, idx, -1))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D9E5F1] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === honors.length - 1}
                      onClick={() => setHonors(reorderList(honors, idx, 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D9E5F1] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setHonors(honors.filter((x) => x.id !== hn.id))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="sm:col-span-4">
                    <ImageField
                      label="Ảnh hiện vật thật"
                      value={hn.imageUrl}
                      accept="image/png,image/jpeg,image/webp"
                      onUpload={onUploadFile}
                      onChange={(url) => update({ imageUrl: url })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-bold">Mô tả ngắn ({lang.toUpperCase()})</label>
                    <Textarea
                      value={lang === "vi" ? hn.summaryVi : hn.summaryEn}
                      onChange={(e) =>
                        update(
                          lang === "vi"
                            ? { summaryVi: e.target.value }
                            : { summaryEn: e.target.value }
                        )
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-bold">Chi tiết trong popup ({lang.toUpperCase()})</label>
                    <Textarea
                      value={lang === "vi" ? hn.detailVi : hn.detailEn}
                      onChange={(e) =>
                        update(
                          lang === "vi"
                            ? { detailVi: e.target.value }
                            : { detailEn: e.target.value }
                        )
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* =================== 6. EXPERIENCE BENTO MEDIA =================== */}
        {cmsSection === "media" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF3F8] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#002B63]">
                  Thư viện ảnh Không gian trải nghiệm (Bento Grid)
                </h3>
                <p className="text-xs text-[#4B5E76]">
                  8 thẻ đầu tiên sẽ hiển thị trên lưới Bento của trang chủ.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <LangToggle lang={lang} onChange={setLang} />
                <Button variant="outline" size="sm" onClick={handleAddMedia}>
                  <Plus className="h-3.5 w-3.5" /> Thêm hoạt động
                </Button>
                <Button
                  size="sm"
                  disabled={savingCms}
                  onClick={() => onSaveTarget("media", media)}
                >
                  {savingCms && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Lưu thư viện
                </Button>
              </div>
            </div>

            {media.map((m, idx) => {
              const update = (patch: Partial<GalleryMedia>) => {
                const next = [...media];
                next[idx] = { ...m, ...patch };
                setMedia(next);
              };
              return (
                <div
                  key={m.id}
                  className="grid gap-3 rounded-xl border border-[#D9E5F1] p-4 sm:grid-cols-3 text-xs"
                >
                  <div>
                    <label className="mb-1 block font-bold">Tiêu đề ({lang.toUpperCase()})</label>
                    <Input
                      value={lang === "vi" ? m.titleVi : m.titleEn}
                      onChange={(e) =>
                        update(
                          lang === "vi"
                            ? { titleVi: e.target.value }
                            : { titleEn: e.target.value }
                        )
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold">Mô tả ngắn ({lang.toUpperCase()})</label>
                    <Input
                      value={lang === "vi" ? m.subtitleVi : m.subtitleEn}
                      onChange={(e) =>
                        update(
                          lang === "vi"
                            ? { subtitleVi: e.target.value }
                            : { subtitleEn: e.target.value }
                        )
                      }
                    />
                  </div>
                  <div className="flex items-end gap-1.5">
                    <div className="flex-1">
                      <label className="mb-1 block font-bold">Nhóm</label>
                      <Select
                        value={m.category}
                        onChange={(e) =>
                          update({
                            category: e.target.value as GalleryMedia["category"],
                          })
                        }
                      >
                        {MEDIA_CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => setMedia(reorderList(media, idx, -1))}
                      className="flex h-11 w-9 items-center justify-center rounded-lg border border-[#D9E5F1] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === media.length - 1}
                      onClick={() => setMedia(reorderList(media, idx, 1))}
                      className="flex h-11 w-9 items-center justify-center rounded-lg border border-[#D9E5F1] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMedia(media.filter((x) => x.id !== m.id))}
                      className="flex h-11 w-9 items-center justify-center rounded-lg text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="sm:col-span-3">
                    <ImageField
                      label={`Ảnh thẻ #${idx + 1}`}
                      value={m.imageUrl}
                      accept="image/png,image/jpeg,image/webp"
                      onUpload={onUploadFile}
                      onChange={(url) => update({ imageUrl: url })}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* =================== 7. FAQS =================== */}
        {cmsSection === "faqs" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF3F8] pb-4">
              <h3 className="text-lg font-bold text-[#002B63]">
                Quản lý Câu hỏi thường gặp (FAQ)
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <LangToggle lang={lang} onChange={setLang} />
                <Button variant="outline" size="sm" onClick={handleAddFaq}>
                  <Plus className="h-3.5 w-3.5" /> Thêm câu hỏi
                </Button>
                <Button
                  size="sm"
                  disabled={savingCms}
                  onClick={() => onSaveTarget("faqs", faqs)}
                >
                  {savingCms && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Lưu FAQ
                </Button>
              </div>
            </div>

            {faqs.map((f, idx) => {
              const update = (patch: Partial<FaqItem>) => {
                const next = [...faqs];
                next[idx] = { ...f, ...patch };
                setFaqs(next);
              };
              return (
                <div
                  key={f.id}
                  className="space-y-2.5 rounded-xl border border-[#D9E5F1] p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={f.visible}
                        onChange={(e) => update({ visible: e.target.checked })}
                      />
                      Hiển thị câu hỏi #{idx + 1}
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => setFaqs(reorderList(faqs, idx, -1))}
                        className="flex h-7 w-7 items-center justify-center rounded border border-[#D9E5F1] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === faqs.length - 1}
                        onClick={() => setFaqs(reorderList(faqs, idx, 1))}
                        className="flex h-7 w-7 items-center justify-center rounded border border-[#D9E5F1] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setFaqs(faqs.filter((x) => x.id !== f.id))}
                        className="flex h-7 w-7 items-center justify-center rounded text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <Input
                    value={lang === "vi" ? f.questionVi : f.questionEn}
                    placeholder={`Câu hỏi (${lang.toUpperCase()})`}
                    onChange={(e) =>
                      update(
                        lang === "vi"
                          ? { questionVi: e.target.value }
                          : { questionEn: e.target.value }
                      )
                    }
                  />
                  <Textarea
                    value={lang === "vi" ? f.answerVi : f.answerEn}
                    placeholder={`Câu trả lời (${lang.toUpperCase()})`}
                    onChange={(e) =>
                      update(
                        lang === "vi"
                          ? { answerVi: e.target.value }
                          : { answerEn: e.target.value }
                      )
                    }
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* =================== 8. BACKUP =================== */}
        {cmsSection === "backup" && (
          <div className="space-y-5 text-sm">
            <h3 className="text-lg font-bold text-[#002B63]">
              Sao lưu &amp; Khôi phục dữ liệu
            </h3>
            <p className="text-xs text-[#4B5E76]">
              Xuất toàn bộ cấu hình CMS, danh sách đại biểu và nhật ký thao tác ra tệp JSON.
              Chỉ tài khoản <strong>Super Admin</strong> mới thực hiện được.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="/api/admin/backup"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#002B63] px-5 text-xs font-bold text-white"
              >
                <Download className="h-4 w-4" />
                Tải bản sao lưu JSON
              </a>
              <label className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D9E5F1] bg-white px-5 text-xs font-bold text-[#002B63] cursor-pointer hover:bg-[#F3F8FC]">
                <Upload className="h-4 w-4" />
                Khôi phục từ JSON
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    const text = await f.text();
                    const res = await fetch("/api/admin/backup", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: text,
                    });
                    const d = await res.json();
                    onNotify(res.ok ? "Đã khôi phục dữ liệu thành công." : d.error);
                    if (res.ok) onReload();
                  }}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs sm:grid-cols-3">
              <div className="rounded-xl bg-[#F3F8FC] p-3">
                <p className="text-[#4B5E76]">Phiên chương trình</p>
                <p className="mt-1 text-lg font-extrabold text-[#002B63]">{sessions.length}</p>
              </div>
              <div className="rounded-xl bg-[#F3F8FC] p-3">
                <p className="text-[#4B5E76]">Diễn giả</p>
                <p className="mt-1 text-lg font-extrabold text-[#002B63]">{speakers.length}</p>
              </div>
              <div className="rounded-xl bg-[#F3F8FC] p-3">
                <p className="text-[#4B5E76]">Đối tác / Tài trợ</p>
                <p className="mt-1 text-lg font-extrabold text-[#002B63]">{partners.length}</p>
              </div>
              <div className="rounded-xl bg-[#F3F8FC] p-3">
                <p className="text-[#4B5E76]">Hiện vật Tôn vinh</p>
                <p className="mt-1 text-lg font-extrabold text-[#002B63]">{honors.length}</p>
              </div>
              <div className="rounded-xl bg-[#F3F8FC] p-3">
                <p className="text-[#4B5E76]">Ảnh Bento Grid</p>
                <p className="mt-1 text-lg font-extrabold text-[#002B63]">{media.length}</p>
              </div>
              <div className="rounded-xl bg-[#F3F8FC] p-3">
                <p className="text-[#4B5E76]">Thời hạn lưu trữ</p>
                <p className="mt-1 text-lg font-extrabold text-[#002B63]">
                  {settings.retentionDays} ngày
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

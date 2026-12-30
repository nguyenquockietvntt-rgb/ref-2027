"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Button, Input, Select, Textarea } from "./ui/primitives";
import {
  ATTENDANCE_OPTION_LABELS,
  DELEGATE_CATEGORY_LABELS,
  type AttendanceKey,
  type DelegateCategory,
  type Locale,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface CapacityInfo {
  full_day: { used: number; capacity: number };
  morning: { used: number; capacity: number };
  afternoon: { used: number; capacity: number };
  gala: { used: number; capacity: number };
}

const ATTENDANCE_KEYS: AttendanceKey[] = [
  "full_day",
  "morning",
  "afternoon",
  "gala",
  "exhibition",
  "b2b_matching",
  "interested_speaking",
  "interested_sponsorship",
  "interested_booth",
  "interested_record_nomination",
];

export function RegistrationWizard({
  locale = "vi",
  registrationOpen = true,
  compact = false,
}: {
  locale?: Locale;
  registrationOpen?: boolean;
  compact?: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [capacity, setCapacity] = useState<CapacityInfo | null>(null);
  const [isOpen, setIsOpen] = useState(registrationOpen);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    academicTitle: "",
    position: "",
    organization: "",
    phone: "",
    email: "",
    province: "",
    country: "Việt Nam",
    industry: "",
    category: "guest" as DelegateCategory,
    attendance: ["full_day", "morning", "afternoon"] as AttendanceKey[],
    invitationCode: "",
    networkingNeeds: "",
    specialSupport: "",
    note: "",
    consentAccurate: false,
    consentPrivacy: false,
    consentNewsletter: false,
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",
    websiteTrap: "",
  });

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || typeof window === "undefined") return;
      const sp = new URLSearchParams(window.location.search);
      const utmSource = sp.get("utm_source");
      const utmMedium = sp.get("utm_medium");
      const utmCampaign = sp.get("utm_campaign");
      if (utmSource || utmMedium || utmCampaign) {
        setForm((prev) => ({
          ...prev,
          utmSource: utmSource || prev.utmSource,
          utmMedium: utmMedium || prev.utmMedium,
          utmCampaign: utmCampaign || prev.utmCampaign,
        }));
      }
    });
    fetch("/api/capacity")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (d.capacity) setCapacity(d.capacity);
        if (typeof d.registrationOpen === "boolean") setIsOpen(d.registrationOpen);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const toggleAttendance = (key: AttendanceKey) => {
    setForm((prev) => {
      const has = prev.attendance.includes(key);
      const next = has
        ? prev.attendance.filter((k) => k !== key)
        : [...prev.attendance, key];
      return { ...prev, attendance: next };
    });
  };

  const validateStep1 = (): boolean => {
    if (form.fullName.trim().length < 2) {
      setError(locale === "vi" ? "Vui lòng nhập họ và tên đầy đủ." : "Please enter your full name.");
      return false;
    }
    if (form.organization.trim().length < 2) {
      setError(locale === "vi" ? "Vui lòng nhập đơn vị công tác." : "Please enter your organization.");
      return false;
    }
    if (!/^[0-9+\-\s()]{8,20}$/.test(form.phone.trim())) {
      setError(locale === "vi" ? "Số điện thoại chưa hợp lệ." : "Please enter a valid phone number.");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError(locale === "vi" ? "Địa chỉ email chưa hợp lệ." : "Please enter a valid email address.");
      return false;
    }
    setError(null);
    return true;
  };

  const validateStep2 = (): boolean => {
    if (form.attendance.length === 0) {
      setError(
        locale === "vi"
          ? "Vui lòng chọn ít nhất một nhu cầu tham dự."
          : "Please select at least one attendance option."
      );
      return false;
    }
    setError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.consentAccurate || !form.consentPrivacy) {
      setError(
        locale === "vi"
          ? "Vui lòng tích đồng ý xác nhận thông tin và chính sách bảo vệ dữ liệu cá nhân."
          : "Please confirm accuracy and privacy policy consent."
      );
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Đăng ký chưa thành công.");
        setSubmitting(false);
        return;
      }

      // Store minimal confirmation metadata in sessionStorage for confirmation page display
      try {
        sessionStorage.setItem(
          `ref2027_confirm_${data.registration.registrationCode}`,
          JSON.stringify(data)
        );
      } catch {}

      router.push(
        `/xac-nhan/${encodeURIComponent(data.registration.registrationCode)}`
      );
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
      setSubmitting(false);
    }
  };

  if (!isOpen) {
    return (
      <div className="rounded-[20px] border border-[#D9E5F1] bg-[#F3F8FC] p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-[#C99A42]" />
        <h3 className="mt-4 text-xl font-bold text-[#002B63]">
          {locale === "vi" ? "Cổng đăng ký hiện đang tạm đóng" : "Registration is currently closed"}
        </h3>
        <p className="mt-2 text-sm text-[#4B5E76]">
          {locale === "vi"
            ? "Vui lòng theo dõi thông báo từ Ban tổ chức hoặc liên hệ khi cần hỗ trợ khẩn cấp."
            : "Please follow official announcements from the Organizing Committee."}
        </p>
      </div>
    );
  }

  const steps = [
    { id: 1, title: locale === "vi" ? "Thông tin đại biểu" : "Delegate Info" },
    { id: 2, title: locale === "vi" ? "Nhu cầu tham dự" : "Attendance" },
    { id: 3, title: locale === "vi" ? "Xác nhận" : "Review & Confirm" },
  ];

  const getCapNote = (key: AttendanceKey) => {
    if (!capacity) return null;
    if (key === "full_day" || key === "morning" || key === "afternoon" || key === "gala") {
      const slot = capacity[key];
      const rem = Math.max(0, slot.capacity - slot.used);
      if (rem === 0) {
        return (
          <span className="ml-auto rounded-full bg-[#FFFAEB] px-2 py-0.5 text-[10px] font-bold text-[#B54708]">
            {locale === "vi" ? "Danh sách chờ" : "Waitlist"}
          </span>
        );
      }
      return (
        <span className="ml-auto text-[11px] font-medium text-[#4B5E76] tabular-nums">
          {rem}/{slot.capacity}
        </span>
      );
    }
    return null;
  };

  return (
    <div
      className={cn(
        "rounded-[24px] border border-[#D9E5F1] bg-white shadow-[0_18px_50px_rgba(0,43,99,0.08)]",
        compact ? "p-5 sm:p-7" : "p-6 sm:p-9"
      )}
    >
      {/* Progress Bar */}
      <div className="mb-7">
        <div className="flex items-center justify-between gap-2">
          {steps.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (s.id < step) setStep(s.id as 1 | 2 | 3);
              }}
              className={cn(
                "flex flex-1 items-center gap-2 text-left transition-colors",
                s.id <= step ? "text-[#002B63]" : "text-[#8FA2B7]",
                s.id < step ? "cursor-pointer" : "cursor-default"
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold transition-colors",
                  s.id < step
                    ? "bg-[#00865E] text-white"
                    : s.id === step
                    ? "bg-[#002B63] text-white"
                    : "bg-[#EEF3F8] text-[#6B7E93]"
                )}
              >
                {s.id < step ? <CheckCircle2 className="h-4 w-4" /> : s.id}
              </span>
              <span className="hidden text-xs font-bold sm:inline">
                {s.title}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#004A98] to-[#00865E] transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {/* Honeypot anti-spam field */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.websiteTrap}
          onChange={(e) => setForm({ ...form, websiteTrap: e.target.value })}
          className="hidden"
          aria-hidden="true"
        />

        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Họ và tên *" : "Full Name *"}
                </label>
                <Input
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder={locale === "vi" ? "Nguyễn Văn A" : "Nguyen Van A"}
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Học hàm, học vị" : "Title / Degree"}
                </label>
                <Input
                  value={form.academicTitle}
                  onChange={(e) =>
                    setForm({ ...form, academicTitle: e.target.value })
                  }
                  placeholder="GS., PGS., TS., ThS., KTS..."
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Chức vụ" : "Position / Role"}
                </label>
                <Input
                  value={form.position}
                  onChange={(e) => setForm({ ...form, position: e.target.value })}
                  placeholder={locale === "vi" ? "Giám đốc / Nghiên cứu viên..." : "Director / Researcher..."}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Đơn vị công tác *" : "Organization *"}
                </label>
                <Input
                  value={form.organization}
                  onChange={(e) =>
                    setForm({ ...form, organization: e.target.value })
                  }
                  placeholder={locale === "vi" ? "Tên công ty, viện, trường hoặc tổ chức" : "Company, institute, or organization"}
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Số điện thoại *" : "Phone *"}
                </label>
                <Input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="09xx xxx xxx"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  Email *
                </label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="ten@donvi.vn"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Tỉnh / Thành phố" : "City / Province"}
                </label>
                <Input
                  value={form.province}
                  onChange={(e) => setForm({ ...form, province: e.target.value })}
                  placeholder="TP. Hồ Chí Minh"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Quốc gia" : "Country"}
                </label>
                <Input
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  placeholder="Việt Nam"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Lĩnh vực hoạt động" : "Industry / Field"}
                </label>
                <Input
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  placeholder={locale === "vi" ? "Công nghệ, Di sản, ESG, Giáo dục..." : "Tech, Heritage, ESG, Education..."}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Phân loại đại biểu *" : "Delegate Category *"}
                </label>
                <Select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as DelegateCategory })
                  }
                >
                  {(Object.keys(DELEGATE_CATEGORY_LABELS) as DelegateCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {DELEGATE_CATEGORY_LABELS[k][locale]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-3 text-xs font-medium text-[#B42318]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={() => {
                  if (validateStep1()) setStep(2);
                }}
              >
                {locale === "vi" ? "Tiếp tục bước 2" : "Next: Attendance"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <p className="mb-2.5 text-xs font-bold text-[#002B63] uppercase tracking-wider">
                {locale === "vi"
                  ? "Chọn phiên & nhu cầu tham dự *"
                  : "Select sessions & interests *"}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {ATTENDANCE_KEYS.map((key) => {
                  const checked = form.attendance.includes(key);
                  return (
                    <label
                      key={key}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border p-3 text-xs font-semibold transition-all cursor-pointer",
                        checked
                          ? "border-[#004A98] bg-[#F3F8FC] text-[#002B63]"
                          : "border-[#D9E5F1] bg-white text-[#354B66] hover:border-[#0077CE]/50"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAttendance(key)}
                        className="h-4 w-4 rounded accent-[#002B63]"
                      />
                      <span className="leading-snug">
                        {ATTENDANCE_OPTION_LABELS[key][locale]}
                      </span>
                      {getCapNote(key)}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Mã thư mời (nếu có)" : "Invitation Code (optional)"}
                </label>
                <Input
                  value={form.invitationCode}
                  onChange={(e) =>
                    setForm({ ...form, invitationCode: e.target.value })
                  }
                  placeholder="VD: REF-VIP-2027"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Yêu cầu hỗ trợ đặc biệt" : "Special Assistance"}
                </label>
                <Input
                  value={form.specialSupport}
                  onChange={(e) =>
                    setForm({ ...form, specialSupport: e.target.value })
                  }
                  placeholder={locale === "vi" ? "Ăn chay, lối đi xe lăn, phiên dịch..." : "Dietary, accessibility..."}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Nhu cầu kết nối" : "Networking Goals"}
                </label>
                <Input
                  value={form.networkingNeeds}
                  onChange={(e) =>
                    setForm({ ...form, networkingNeeds: e.target.value })
                  }
                  placeholder={locale === "vi" ? "Đối tác công nghệ, đầu tư, báo chí, đề xuất tham luận..." : "Tech partners, investors, press..."}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
                  {locale === "vi" ? "Ghi chú gửi Ban tổ chức" : "Notes for Organizers"}
                </label>
                <Textarea
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder={locale === "vi" ? "Số lượng đi cùng (nếu đăng ký theo đoàn), chủ đề tham luận đề xuất..." : "Group size, proposed speaking topic..."}
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-3 text-xs font-medium text-[#B42318]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" />
                {locale === "vi" ? "Quay lại" : "Back"}
              </Button>
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={() => {
                  if (validateStep2()) setStep(3);
                }}
              >
                {locale === "vi" ? "Tiếp tục xác nhận" : "Review"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#D9E5F1] bg-[#F3F8FC] p-5 text-sm">
              <div className="flex items-center justify-between border-b border-[#D9E5F1] pb-3">
                <h4 className="font-bold text-[#002B63]">
                  {locale === "vi" ? "Tóm tắt hồ sơ đăng ký" : "Registration Summary"}
                </h4>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-[#0077CE] hover:underline cursor-pointer"
                >
                  {locale === "vi" ? "Chỉnh sửa" : "Edit"}
                </button>
              </div>
              <dl className="mt-3 grid gap-x-6 gap-y-2.5 sm:grid-cols-2 text-xs">
                <div>
                  <dt className="text-[#4B5E76]">{locale === "vi" ? "Đại biểu" : "Delegate"}</dt>
                  <dd className="font-bold text-[#002B63]">
                    {[form.academicTitle, form.fullName].filter(Boolean).join(" ")}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4B5E76]">{locale === "vi" ? "Nhóm đại biểu" : "Category"}</dt>
                  <dd className="font-bold text-[#002B63]">
                    {DELEGATE_CATEGORY_LABELS[form.category][locale]}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4B5E76]">{locale === "vi" ? "Đơn vị" : "Organization"}</dt>
                  <dd className="font-semibold text-[#0A203D]">{form.organization}</dd>
                </div>
                <div>
                  <dt className="text-[#4B5E76]">{locale === "vi" ? "Liên hệ" : "Contact"}</dt>
                  <dd className="font-semibold text-[#0A203D]">
                    {form.phone} · {form.email}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[#4B5E76]">{locale === "vi" ? "Nhu cầu tham dự" : "Selections"}</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {form.attendance.map((k) => (
                      <span
                        key={k}
                        className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#004A98] border border-[#CBD9E7]"
                      >
                        {ATTENDANCE_OPTION_LABELS[k][locale]}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-2.5">
              <label className="flex items-start gap-2.5 text-xs text-[#243B56] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consentAccurate}
                  onChange={(e) =>
                    setForm({ ...form, consentAccurate: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded accent-[#002B63]"
                />
                <span>
                  {locale === "vi"
                    ? "Tôi xác nhận thông tin đăng ký là chính xác. *"
                    : "I confirm the registration details above are accurate. *"}
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-[#243B56] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consentPrivacy}
                  onChange={(e) =>
                    setForm({ ...form, consentPrivacy: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded accent-[#002B63]"
                />
                <span>
                  {locale === "vi"
                    ? "Tôi đồng ý với chính sách xử lý dữ liệu cá nhân phục vụ tổ chức Diễn đàn. *"
                    : "I agree to personal data processing for event operations. *"}
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-[#4B5E76] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consentNewsletter}
                  onChange={(e) =>
                    setForm({ ...form, consentNewsletter: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded accent-[#002B63]"
                />
                <span>
                  {locale === "vi"
                    ? "Tôi đồng ý nhận thông tin về các chương trình tiếp theo (không bắt buộc)."
                    : "I agree to receive updates about future programs (optional)."}
                </span>
              </label>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-[#F3F8FC] px-3.5 py-2.5 text-[11px] text-[#4B5E76]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#00865E]" />
              <span>
                {locale === "vi"
                  ? "Vé điện tử QR chỉ được kích hoạt sau khi Ban tổ chức phê duyệt (trừ khi bật chế độ duyệt tự động). Dữ liệu cá nhân được bảo mật và không công khai."
                  : "QR e-tickets are activated only after organizer approval. Personal data is kept private."}
              </span>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-3 text-xs font-medium text-[#B42318]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="h-4 w-4" />
                {locale === "vi" ? "Quay lại" : "Back"}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {locale === "vi" ? "Hoàn tất đăng ký" : "Complete Registration"}
              </Button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

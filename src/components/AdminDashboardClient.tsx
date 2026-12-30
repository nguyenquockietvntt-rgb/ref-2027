"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Check,
  Database,
  Download,
  FileSpreadsheet,
  History,
  IdCard,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Printer,
  QrCode,
  Search,
  Settings,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { AdminCharts } from "./AdminCharts";
import { AdminCmsEditor } from "./AdminCmsEditor";
import { Badge, Button, Input, Modal, Select, Textarea } from "./ui/primitives";
import {
  ADMIN_ROLE_LABELS,
  DELEGATE_CATEGORY_LABELS,
  STATUS_LABELS,
  type AdminUserSession,
  type AuditLogEntry,
  type BadgeTier,
  type EventSettings,
  type FaqItem,
  type GalleryMedia,
  type HonorItem,
  type Partner,
  type ProgramSession,
  type Registration,
  type RegistrationStatus,
  type Speaker,
} from "@/lib/types";
import { cn, formatVietnamDateTime } from "@/lib/utils";

type TabId = "overview" | "delegates" | "cms" | "audit";

export function AdminDashboardClient({
  initialUser,
}: {
  initialUser: AdminUserSession;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("overview");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [stats, setStats] = useState({
    total: 0,
    approved: 0,
    pending: 0,
    rejected: 0,
    waitlist: 0,
    checkedIn: 0,
    morning: 0,
    afternoon: 0,
    gala: 0,
  });
  const [dailySeries, setDailySeries] = useState<{ date: string; count: number }[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<{ name: string; value: number }[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [mode, setMode] = useState<{ database: string; email: string }>({
    database: "demo-file",
    email: "unconfigured",
  });

  // Delegates state
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sessionFilter, setSessionFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editReg, setEditReg] = useState<Registration | null>(null);
  const [badgeReg, setBadgeReg] = useState<Registration | null>(null);
  const [badgeQrUrl, setBadgeQrUrl] = useState<string>("");
  const importInputRef = useRef<HTMLInputElement>(null);

  // CMS state
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [sessions, setSessions] = useState<ProgramSession[]>([]);
  const [speakers, setSpeakers] = useState<Speaker[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [honors, setHonors] = useState<HonorItem[]>([]);
  const [media, setMedia] = useState<GalleryMedia[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [savingCms, setSavingCms] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, regRes, cmsRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/registrations"),
        fetch("/api/cms"),
      ]);
      if (ovRes.status === 401) {
        router.push("/admin/login");
        return;
      }
      const ov = await ovRes.json();
      setStats(ov.stats);
      setDailySeries(ov.dailySeries || []);
      setCategoryBreakdown(ov.categoryBreakdown || []);
      setAuditLogs(ov.auditLogs || []);
      if (ov.mode) setMode(ov.mode);

      if (regRes.ok) {
        const rd = await regRes.json();
        setRegistrations(rd.registrations || []);
      }
      if (cmsRes.ok) {
        const cd = await cmsRes.json();
        setSettings(cd.settings);
        setSessions(cd.sessions || []);
        setSpeakers(cd.speakers || []);
        setPartners(cd.partners || []);
        setHonors(cd.honors || []);
        setMedia(cd.media || []);
        setFaqs(cd.faqs || []);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void loadAll();
    });
    return () => cancelAnimationFrame(id);
  }, [loadAll]);

  const filteredRegs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registrations.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (categoryFilter !== "all" && r.category !== categoryFilter) return false;
      if (sessionFilter !== "all" && !r.attendance.includes(sessionFilter as never))
        return false;
      if (q) {
        const hay =
          `${r.registrationCode} ${r.fullName} ${r.email} ${r.phone} ${r.organization}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [registrations, search, statusFilter, categoryFilter, sessionFilter]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleSingleAction = async (
    id: string,
    patch: Partial<Registration> & { resendEmail?: boolean }
  ) => {
    const res = await fetch(`/api/registrations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Không cập nhật được.");
      return;
    }
    if (d.emailResult && !d.emailResult.sent) {
      notify(`Đã cập nhật. Lưu ý email: ${d.emailResult.reason}`);
    } else if (d.emailResult?.sent) {
      notify("Đã cập nhật và gửi email thông báo thành công.");
    } else {
      notify("Đã cập nhật hồ sơ đại biểu.");
    }
    await loadAll();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Xác nhận xóa vĩnh viễn hồ sơ đại biểu này?")) return;
    const res = await fetch(`/api/registrations/${id}`, { method: "DELETE" });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Không xóa được.");
      return;
    }
    notify("Đã xóa hồ sơ.");
    await loadAll();
  };

  const handleBulk = async (
    action: "approve" | "reject" | "waitlist" | "resend"
  ) => {
    if (!selectedIds.length) return;
    const res = await fetch("/api/registrations/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selectedIds, action }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Thao tác hàng loạt thất bại.");
      return;
    }
    setSelectedIds([]);
    notify(
      `Đã xử lý ${d.updatedCount} hồ sơ.` +
        (d.emailUnconfiguredCount
          ? ` (${d.emailUnconfiguredCount} hồ sơ chưa gửi email do chưa cấu hình Resend)`
          : "")
    );
    await loadAll();
  };

  const handleImportExcel = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/registrations/import", {
      method: "POST",
      body: fd,
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Import thất bại.");
      return;
    }
    notify(`Import hoàn tất: thêm ${d.imported} hồ sơ, bỏ qua ${d.skipped} trùng/lỗi.`);
    await loadAll();
  };

  const openBadge = async (reg: Registration) => {
    setBadgeReg(reg);
    const qr = await QRCode.toDataURL(reg.qrToken, {
      width: 240,
      margin: 1,
      color: { dark: "#002B63", light: "#FFFFFF" },
    });
    setBadgeQrUrl(qr);
  };

  const saveCmsTarget = async (target: string, data: unknown) => {
    setSavingCms(true);
    try {
      const res = await fetch("/api/cms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, data }),
      });
      const d = await res.json();
      if (!res.ok) {
        notify(d.error || "Lưu thất bại.");
      } else {
        notify(`Đã lưu cập nhật ${target} thành công.`);
        await loadAll();
      }
    } finally {
      setSavingCms(false);
    }
  };

  const uploadFile = async (file: File): Promise<string | null> => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Tải tệp thất bại.");
      return null;
    }
    return d.url;
  };

  const statusVariant = (st: RegistrationStatus) =>
    st === "approved"
      ? "green"
      : st === "waitlist"
      ? "amber"
      : st === "rejected"
      ? "red"
      : "blue";

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#0A203D]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#D9E5F1] bg-white no-print">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/">
              <BrandLogo compact />
            </Link>
            <div>
              <p className="text-sm font-extrabold text-[#002B63]">
                REF 2027 · Quản trị
              </p>
              <p className="text-[11px] text-[#4B5E76]">
                {initialUser.name} ·{" "}
                <span className="font-semibold text-[#0077CE]">
                  {ADMIN_ROLE_LABELS[initialUser.role]}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={mode.database === "supabase" ? "green" : "amber"}>
              <Database className="h-3 w-3" />
              {mode.database === "supabase" ? "Supabase" : "Demo cục bộ"}
            </Badge>
            <Link
              href="/check-in"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full bg-[#00865E] px-4 text-xs font-bold text-white hover:bg-[#006B4B]"
            >
              <QrCode className="h-3.5 w-3.5" />
              QR Check-in
            </Link>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 max-w-sm rounded-2xl border border-[#002B63]/15 bg-[#002B63] px-4 py-3 text-xs font-semibold text-white shadow-xl no-print">
          {toast}
        </div>
      )}

      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {/* Nav Tabs */}
        <div className="mb-6 flex flex-wrap items-center gap-2 no-print">
          {[
            { id: "overview", label: "Tổng quan", icon: LayoutDashboard },
            { id: "delegates", label: `Đại biểu (${registrations.length})`, icon: Users },
            { id: "cms", label: "Nội dung CMS", icon: Settings },
            { id: "audit", label: "Nhật ký", icon: History },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as TabId)}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-bold transition-colors cursor-pointer",
                  tab === t.id
                    ? "border-[#002B63] bg-[#002B63] text-white"
                    : "border-[#D9E5F1] bg-white text-[#354B66] hover:border-[#002B63]/40"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#0077CE]" />
          </div>
        ) : (
          <>
            {/* ==================== TAB 1: OVERVIEW ==================== */}
            {tab === "overview" && (
              <div className="space-y-6">
                {mode.email === "unconfigured" && (
                  <div className="rounded-xl border border-[#C99A42]/35 bg-[#FFFAEB] px-4 py-3 text-xs text-[#7B560E]">
                    <strong>Lưu ý vận hành:</strong> Dịch vụ email (<code>RESEND_API_KEY</code>) chưa được cấu hình. Khi duyệt hồ sơ, hệ thống vẫn cấp vé QR nhưng không gửi email tự động cho đến khi bạn thêm khóa API trong <code>.env.local</code>.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-8">
                  {[
                    { label: "Tổng đăng ký", val: stats.total, color: "text-[#002B63]" },
                    { label: "Đã xác nhận", val: stats.approved, color: "text-[#00865E]" },
                    { label: "Chờ duyệt", val: stats.pending, color: "text-[#0077CE]" },
                    { label: "Danh sách chờ", val: stats.waitlist, color: "text-[#B54708]" },
                    { label: "Từ chối", val: stats.rejected, color: "text-[#B42318]" },
                    { label: "Đã check-in", val: stats.checkedIn, color: "text-[#00865E]" },
                    { label: "Buổi sáng", val: stats.morning, color: "text-[#004A98]" },
                    { label: "Gala Luncheon", val: stats.gala, color: "text-[#8C6313]" },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="rounded-2xl border border-[#D9E5F1] bg-white p-4"
                    >
                      <p className="text-[11px] font-semibold text-[#4B5E76]">
                        {kpi.label}
                      </p>
                      <p
                        className={cn(
                          "mt-2 font-display text-3xl font-extrabold tabular-nums",
                          kpi.color
                        )}
                      >
                        {kpi.val}
                      </p>
                    </div>
                  ))}
                </div>

                <AdminCharts
                  dailySeries={dailySeries}
                  categoryBreakdown={categoryBreakdown}
                />
              </div>
            )}

            {/* ==================== TAB 2: DELEGATES ==================== */}
            {tab === "delegates" && (
              <div className="space-y-4">
                {/* Filter & Actions Bar */}
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#D9E5F1] bg-white p-4 no-print">
                  <div className="relative min-w-[220px] flex-1">
                    <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#647991]" />
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Tìm theo tên, email, SĐT, đơn vị, mã..."
                      className="pl-9"
                    />
                  </div>
                  <Select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-auto"
                  >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="pending">Chờ xác nhận</option>
                    <option value="approved">Đã xác nhận</option>
                    <option value="waitlist">Danh sách chờ</option>
                    <option value="rejected">Từ chối</option>
                  </Select>
                  <Select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-auto"
                  >
                    <option value="all">Mọi nhóm đại biểu</option>
                    {Object.entries(DELEGATE_CATEGORY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.vi}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={sessionFilter}
                    onChange={(e) => setSessionFilter(e.target.value)}
                    className="w-auto"
                  >
                    <option value="all">Mọi phiên</option>
                    <option value="morning">Buổi sáng</option>
                    <option value="afternoon">Buổi chiều</option>
                    <option value="gala">Gala Luncheon</option>
                  </Select>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void (async () => {
                          const res = await fetch("/api/registrations/export?format=xlsx");
                          if (!res.ok) {
                            notify("Không thể xuất tệp Excel.");
                            return;
                          }
                          const blob = await res.blob();
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = "REF2027-dai-bieu.xlsx";
                          a.click();
                          setTimeout(() => URL.revokeObjectURL(url), 1000);
                        })();
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D9E5F1] bg-[#F3F8FC] px-3.5 text-xs font-bold text-[#002B63] hover:bg-[#E1EEF9] cursor-pointer"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-[#00865E]" />
                      Excel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void (async () => {
                          const res = await fetch("/api/registrations/export?format=csv");
                          if (!res.ok) {
                            notify("Không thể xuất tệp CSV.");
                            return;
                          }
                          const blob = await res.blob();
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = "REF2027-dai-bieu.csv";
                          a.click();
                          setTimeout(() => URL.revokeObjectURL(url), 1000);
                        })();
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D9E5F1] bg-[#F3F8FC] px-3.5 text-xs font-bold text-[#002B63] hover:bg-[#E1EEF9] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      CSV
                    </button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept=".xlsx"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImportExcel(f);
                        e.target.value = "";
                      }}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => importInputRef.current?.click()}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Import
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.print()}
                    >
                      <Printer className="h-3.5 w-3.5" />
                      In DS
                    </Button>
                  </div>
                </div>

                {/* Bulk bar */}
                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#002B63] px-4 py-2.5 text-xs text-white no-print">
                    <span className="font-bold">
                      Đã chọn {selectedIds.length} hồ sơ:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBulk("approve")}
                      className="rounded-full bg-[#00865E] px-3 py-1 font-bold hover:bg-[#00A373] cursor-pointer"
                    >
                      Duyệt hàng loạt
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBulk("waitlist")}
                      className="rounded-full bg-[#C99A42] px-3 py-1 font-bold text-[#001A3D] cursor-pointer"
                    >
                      Danh sách chờ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBulk("reject")}
                      className="rounded-full bg-[#B42318] px-3 py-1 font-bold cursor-pointer"
                    >
                      Từ chối
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBulk("resend")}
                      className="rounded-full bg-white/15 px-3 py-1 font-bold hover:bg-white/25 cursor-pointer"
                    >
                      Gửi lại email
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="ml-auto text-blue-100 underline cursor-pointer"
                    >
                      Bỏ chọn
                    </button>
                  </div>
                )}

                {/* Table */}
                <div className="overflow-x-auto rounded-2xl border border-[#D9E5F1] bg-white">
                  <table className="w-full min-w-[980px] text-left text-xs">
                    <thead className="border-b border-[#D9E5F1] bg-[#F3F8FC] text-[#002B63]">
                      <tr>
                        <th className="p-3 w-10 no-print">
                          <input
                            type="checkbox"
                            checked={
                              filteredRegs.length > 0 &&
                              selectedIds.length === filteredRegs.length
                            }
                            onChange={(e) =>
                              setSelectedIds(
                                e.target.checked
                                  ? filteredRegs.map((r) => r.id)
                                  : []
                              )
                            }
                          />
                        </th>
                        <th className="p-3 font-bold">Mã &amp; Đại biểu</th>
                        <th className="p-3 font-bold">Đơn vị / Liên hệ</th>
                        <th className="p-3 font-bold">Nhóm &amp; Hạng thẻ</th>
                        <th className="p-3 font-bold">Trạng thái</th>
                        <th className="p-3 font-bold">Check-in</th>
                        <th className="p-3 font-bold text-right no-print">
                          Thao tác
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF3F8]">
                      {filteredRegs.map((r) => (
                        <tr key={r.id} className="hover:bg-[#F9FCFF]">
                          <td className="p-3 no-print">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(r.id)}
                              onChange={(e) =>
                                setSelectedIds((prev) =>
                                  e.target.checked
                                    ? [...prev, r.id]
                                    : prev.filter((x) => x !== r.id)
                                )
                              }
                            />
                          </td>
                          <td className="p-3">
                            <p className="font-mono text-[11px] font-bold text-[#004A98]">
                              {r.registrationCode}
                            </p>
                            <p className="font-bold text-[#002B63]">
                              {[r.academicTitle, r.fullName]
                                .filter(Boolean)
                                .join(" ")}
                            </p>
                            <p className="text-[11px] text-[#647991]">
                              {r.position}
                            </p>
                          </td>
                          <td className="p-3">
                            <p className="font-semibold text-[#0A203D]">
                              {r.organization}
                            </p>
                            <p className="text-[11px] text-[#4B5E76]">
                              {r.phone} · {r.email}
                            </p>
                          </td>
                          <td className="p-3 space-y-1">
                            <p className="font-medium text-[#354B66]">
                              {DELEGATE_CATEGORY_LABELS[r.category]?.vi}
                            </p>
                            <Badge variant="gold">{r.badgeTier}</Badge>
                          </td>
                          <td className="p-3">
                            <Badge variant={statusVariant(r.status)}>
                              {STATUS_LABELS[r.status]?.vi}
                            </Badge>
                          </td>
                          <td className="p-3">
                            {r.checkedIn ? (
                              <span className="font-bold text-[#00865E]">
                                Đã vào ({formatVietnamDateTime(r.checkedInAt)})
                              </span>
                            ) : (
                              <span className="text-[#647991]">Chưa</span>
                            )}
                          </td>
                          <td className="p-3 text-right whitespace-nowrap space-x-1 no-print">
                            {r.status !== "approved" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSingleAction(r.id, { status: "approved" })
                                }
                                title="Duyệt hồ sơ"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#00865E]/12 text-[#00865E] hover:bg-[#00865E] hover:text-white cursor-pointer"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                            )}
                            {r.status !== "rejected" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSingleAction(r.id, { status: "rejected" })
                                }
                                title="Từ chối"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3F2] text-[#B42318] hover:bg-[#B42318] hover:text-white cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openBadge(r)}
                              title="In thẻ đeo đại biểu"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F8FC] text-[#004A98] hover:bg-[#004A98] hover:text-white cursor-pointer"
                            >
                              <IdCard className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSingleAction(r.id, { resendEmail: true })
                              }
                              title="Gửi lại thư xác nhận"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F8FC] text-[#002B63] hover:bg-[#002B63] hover:text-white cursor-pointer"
                            >
                              <Mail className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditReg({ ...r })}
                              title="Chỉnh sửa"
                              className="inline-flex h-8 px-2.5 items-center justify-center rounded-lg border border-[#D9E5F1] text-[11px] font-bold text-[#002B63] hover:bg-[#F3F8FC] cursor-pointer"
                            >
                              Sửa
                            </button>
                            {initialUser.role === "super_admin" && (
                              <button
                                type="button"
                                onClick={() => handleDelete(r.id)}
                                title="Xóa"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ==================== TAB 3: CMS ==================== */}
            {tab === "cms" && settings && (
              <AdminCmsEditor
                userRole={initialUser.role}
                settings={settings}
                setSettings={setSettings}
                sessions={sessions}
                setSessions={setSessions}
                speakers={speakers}
                setSpeakers={setSpeakers}
                partners={partners}
                setPartners={setPartners}
                honors={honors}
                setHonors={setHonors}
                media={media}
                setMedia={setMedia}
                faqs={faqs}
                setFaqs={setFaqs}
                savingCms={savingCms}
                onSaveTarget={saveCmsTarget}
                onUploadFile={uploadFile}
                onNotify={notify}
                onReload={loadAll}
              />
            )}

            {/* ==================== TAB 4: AUDIT LOGS ==================== */}
            {tab === "audit" && (
              <div className="rounded-2xl border border-[#D9E5F1] bg-white overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#D9E5F1] bg-[#F3F8FC] text-[#002B63]">
                    <tr>
                      <th className="p-3 font-bold">Thời gian</th>
                      <th className="p-3 font-bold">Tài khoản</th>
                      <th className="p-3 font-bold">Hành động</th>
                      <th className="p-3 font-bold">Nội dung</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3F8]">
                    {auditLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="p-3 tabular-nums text-[#4B5E76]">
                          {formatVietnamDateTime(l.createdAt)}
                        </td>
                        <td className="p-3 font-semibold text-[#002B63]">
                          {l.actorEmail}{" "}
                          <span className="text-[#647991]">({l.actorRole})</span>
                        </td>
                        <td className="p-3">
                          <Badge variant="navy">{l.action}</Badge>
                        </td>
                        <td className="p-3 text-[#354B66]">{l.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* Edit Delegate Modal */}
      <Modal
        open={Boolean(editReg)}
        onClose={() => setEditReg(null)}
        title="Chỉnh sửa hồ sơ đại biểu"
        subtitle={editReg?.registrationCode}
      >
        {editReg && (
          <div className="space-y-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold">Họ và tên</label>
                <Input
                  value={editReg.fullName}
                  onChange={(e) => setEditReg({ ...editReg, fullName: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Đơn vị</label>
                <Input
                  value={editReg.organization}
                  onChange={(e) =>
                    setEditReg({ ...editReg, organization: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Trạng thái</label>
                <Select
                  value={editReg.status}
                  onChange={(e) =>
                    setEditReg({
                      ...editReg,
                      status: e.target.value as RegistrationStatus,
                    })
                  }
                >
                  <option value="pending">Chờ xác nhận</option>
                  <option value="approved">Đã xác nhận</option>
                  <option value="waitlist">Danh sách chờ</option>
                  <option value="rejected">Từ chối</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block font-bold">Hạng thẻ</label>
                <Select
                  value={editReg.badgeTier}
                  onChange={(e) =>
                    setEditReg({
                      ...editReg,
                      badgeTier: e.target.value as BadgeTier,
                    })
                  }
                >
                  {["VVIP", "VIP", "Speaker", "Guest", "Media", "Staff"].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold">Ghi chú nội bộ (chỉ Admin xem)</label>
                <Textarea
                  value={editReg.internalNotes}
                  onChange={(e) =>
                    setEditReg({ ...editReg, internalNotes: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditReg(null)}>
                Hủy
              </Button>
              <Button
                size="sm"
                onClick={async () => {
                  await handleSingleAction(editReg.id, {
                    fullName: editReg.fullName,
                    organization: editReg.organization,
                    status: editReg.status,
                    badgeTier: editReg.badgeTier,
                    internalNotes: editReg.internalNotes,
                  });
                  setEditReg(null);
                }}
              >
                Lưu thay đổi
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Printable Delegate Badge Modal */}
      <Modal
        open={Boolean(badgeReg)}
        onClose={() => setBadgeReg(null)}
        title="Thẻ đeo đại biểu"
        size="sm"
      >
        {badgeReg && (
          <div className="space-y-4">
            <div className="mx-auto max-w-[300px] overflow-hidden rounded-2xl border-2 border-[#002B63] bg-white text-center shadow-sm">
              <div className="bg-[#002B63] px-4 py-4 text-white">
                <p className="text-[10px] font-bold tracking-[0.2em] text-[#00C8F0] uppercase">
                  Record Economic Forum 2027
                </p>
                <p className="mt-1 inline-block rounded-full bg-[#C99A42] px-3 py-0.5 text-xs font-extrabold text-[#001A3D] uppercase">
                  {badgeReg.badgeTier}
                </p>
              </div>
              <div className="p-5 space-y-2">
                <p className="font-display text-xl font-extrabold text-[#002B63]">
                  {[badgeReg.academicTitle, badgeReg.fullName]
                    .filter(Boolean)
                    .join(" ")}
                </p>
                <p className="text-xs font-medium text-[#4B5E76]">
                  {badgeReg.position}
                </p>
                <p className="text-xs font-bold text-[#004A98]">
                  {badgeReg.organization}
                </p>
                {badgeQrUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={badgeQrUrl}
                    alt="QR Thẻ đại biểu"
                    className="mx-auto mt-3 h-32 w-32"
                  />
                )}
                <p className="font-mono text-xs font-bold text-[#002B63]">
                  {badgeReg.registrationCode}
                </p>
              </div>
            </div>
            <div className="flex justify-center gap-2 no-print">
              <Button size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> In thẻ đeo
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

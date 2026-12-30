"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  QrCode,
  Search,
} from "lucide-react";
import { Badge, Button, Input } from "@/components/ui/primitives";
import {
  ATTENDANCE_OPTION_LABELS,
  DELEGATE_CATEGORY_LABELS,
  STATUS_LABELS,
  type AttendanceKey,
  type DelegateCategory,
  type RegistrationStatus,
} from "@/lib/types";
import { formatVietnamDateTime } from "@/lib/utils";

interface LookupResult {
  registrationCode: string;
  fullName: string;
  academicTitle: string;
  position: string;
  organization: string;
  category: DelegateCategory;
  attendance: AttendanceKey[];
  status: RegistrationStatus;
  badgeTier: string;
  checkedIn: boolean;
  checkedInAt: string | null;
  createdAt: string;
  qrToken: string | null;
}

function LookupFormInner() {
  const sp = useSearchParams();
  const [code, setCode] = useState(sp.get("code") || "");
  const [email, setEmail] = useState(sp.get("email") || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LookupResult | null>(null);

  const runLookup = async (c: string, em: string) => {
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: c, email: em }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không tìm thấy hồ sơ.");
      } else {
        setResult(data.registration);
      }
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qc = sp.get("code");
    const qe = sp.get("email");
    if (!qc || !qe) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: qc, email: qe }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error || "Không tìm thấy hồ sơ.");
        } else {
          setResult(data.registration);
        }
      } catch {
        if (!cancelled) setError("Lỗi kết nối máy chủ.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sp]);

  const statusVariant =
    result?.status === "approved"
      ? "green"
      : result?.status === "waitlist"
      ? "amber"
      : result?.status === "rejected"
      ? "red"
      : "blue";

  return (
    <div className="mx-auto max-w-2xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runLookup(code, email);
        }}
        className="rounded-[24px] border border-[#D9E5F1] bg-white p-6 shadow-sm sm:p-8 space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
              Mã đăng ký *
            </label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="REF2027-000001"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
              Email đã đăng ký *
            </label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@donvi.vn"
              required
            />
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-3 text-xs text-[#B42318]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          Tra cứu hồ sơ
        </Button>

        <p className="text-[11px] text-[#647991] text-center">
          Dữ liệu demo để thử nhanh: mã <code>REF2027-000001</code> · email{" "}
          <code>khang.demo@example.invalid</code>
        </p>
      </form>

      {result && (
        <div className="mt-6 rounded-[24px] border border-[#D9E5F1] bg-white p-6 shadow-md sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF3F8] pb-4">
            <div>
              <p className="font-mono text-sm font-extrabold text-[#004A98]">
                {result.registrationCode}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#002B63]">
                {[result.academicTitle, result.fullName].filter(Boolean).join(" ")}
              </h2>
              <p className="text-sm text-[#4B5E76]">
                {result.position ? `${result.position} · ` : ""}
                {result.organization}
              </p>
            </div>
            <Badge variant={statusVariant}>
              {STATUS_LABELS[result.status]?.vi}
            </Badge>
          </div>

          <dl className="mt-5 grid gap-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[#4B5E76]">Nhóm đại biểu</dt>
              <dd className="mt-0.5 font-bold text-[#002B63]">
                {DELEGATE_CATEGORY_LABELS[result.category]?.vi}
              </dd>
            </div>
            <div>
              <dt className="text-[#4B5E76]">Hạng thẻ</dt>
              <dd className="mt-0.5 font-bold text-[#002B63]">{result.badgeTier}</dd>
            </div>
            <div>
              <dt className="text-[#4B5E76]">Ngày gửi đăng ký</dt>
              <dd className="mt-0.5 font-semibold text-[#0A203D] tabular-nums">
                {formatVietnamDateTime(result.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-[#4B5E76]">Trạng thái check-in</dt>
              <dd className="mt-0.5 font-semibold text-[#0A203D]">
                {result.checkedIn ? (
                  <span className="inline-flex items-center gap-1 text-[#00865E]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã check-in ({formatVietnamDateTime(result.checkedInAt)})
                  </span>
                ) : (
                  "Chưa check-in"
                )}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[#4B5E76]">Nội dung tham dự</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {result.attendance.map((a) => (
                  <span
                    key={a}
                    className="rounded-full bg-[#F3F8FC] px-2.5 py-1 text-[11px] font-semibold text-[#004A98]"
                  >
                    {ATTENDANCE_OPTION_LABELS[a]?.vi || a}
                  </span>
                ))}
              </dd>
            </div>
          </dl>

          {result.status === "approved" && result.qrToken ? (
            <div className="mt-6 flex flex-wrap gap-3 border-t border-[#EEF3F8] pt-5">
              <Link
                href={`/ve/${encodeURIComponent(result.qrToken)}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#00865E] px-6 text-xs font-bold text-white uppercase hover:bg-[#006B4B]"
              >
                <QrCode className="h-4 w-4" />
                Mở Vé điện tử QR Code
              </Link>
            </div>
          ) : (
            <div className="mt-6 rounded-xl bg-[#F3F8FC] p-3.5 text-xs text-[#4B5E76]">
              Vé điện tử QR Code sẽ tự động mở khóa khi Ban tổ chức phê duyệt hồ sơ.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function LookupPage() {
  return (
    <div className="min-h-screen bg-[#F3F8FC] px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004A98] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại trang chủ
        </Link>
        <div className="mt-4 mb-8">
          <p className="text-xs font-extrabold tracking-[0.2em] text-[#0077CE] uppercase">
            Record Economic Forum 2027
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#002B63]">
            Tra cứu trạng thái đăng ký
          </h1>
          <p className="mt-2 text-sm text-[#4B5E76]">
            Nhập mã đăng ký (REF2027-XXXXXX) và email đã sử dụng để kiểm tra tình trạng xét duyệt và lấy vé QR.
          </p>
        </div>

        <Suspense fallback={<div className="p-8 text-center text-sm text-[#4B5E76]">Đang tải...</div>}>
          <LookupFormInner />
        </Suspense>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Search,
  XCircle,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { Badge, Button, Input } from "./ui/primitives";
import {
  ATTENDANCE_OPTION_LABELS,
  DELEGATE_CATEGORY_LABELS,
  type AdminUserSession,
  type AttendanceKey,
  type DelegateCategory,
  type RegistrationStatus,
} from "@/lib/types";
import { cn, formatVietnamDateTime } from "@/lib/utils";

interface CheckinResult {
  result: "success" | "already" | "invalid" | "unapproved" | "preview";
  message: string;
  delegate: {
    registrationCode: string;
    fullName: string;
    academicTitle: string;
    position: string;
    organization: string;
    category: DelegateCategory;
    badgeTier: string;
    attendance: AttendanceKey[];
    status: RegistrationStatus;
    checkedIn: boolean;
    checkedInAt: string | null;
    qrToken: string;
  } | null;
}

export function CheckInClient({ user }: { user: AdminUserSession }) {
  const [query, setQuery] = useState("");
  const [scanning, setScanning] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<CheckinResult | null>(null);
  const [history, setHistory] = useState<CheckinResult[]>([]);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const lastTokenRef = useRef<string>("");

  const submitCheckIn = useCallback(
    async (payload: { token?: string; query?: string }) => {
      setBusy(true);
      try {
        const res = await fetch("/api/checkin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, confirm: true }),
        });
        const data = (await res.json()) as CheckinResult & { error?: string };
        if (!res.ok) {
          setLastResult({
            result: "invalid",
            message: data.error || "Không kiểm tra được vé.",
            delegate: null,
          });
        } else {
          setLastResult(data);
          setHistory((prev) => [data, ...prev].slice(0, 8));
        }
      } catch {
        setLastResult({
          result: "invalid",
          message: "Lỗi kết nối máy chủ khi check-in.",
          delegate: null,
        });
      } finally {
        setBusy(false);
      }
    },
    []
  );

  const stopCamera = useCallback(async () => {
    try {
      if (scannerRef.current) {
        await scannerRef.current.stop();
        scannerRef.current.clear();
        scannerRef.current = null;
      }
    } catch {}
    setScanning(false);
  }, []);

  const startCamera = async () => {
    setCamError(null);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const qr = new Html5Qrcode("qr-reader");
      scannerRef.current = qr;
      setScanning(true);
      await qr.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (decodedText) => {
          if (decodedText === lastTokenRef.current) return;
          lastTokenRef.current = decodedText;
          await submitCheckIn({ token: decodedText });
          setTimeout(() => {
            lastTokenRef.current = "";
          }, 3000);
        },
        () => {}
      );
    } catch (err) {
      setScanning(false);
      setCamError(
        err instanceof Error
          ? `Không mở được camera (${err.message}). Vui lòng dùng ô tìm kiếm thủ công bên dưới.`
          : "Không mở được camera trên thiết bị này."
      );
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const resultTone = (r?: CheckinResult["result"]) => {
    if (r === "success")
      return {
        box: "border-[#00865E] bg-[#EEF8F4] text-[#004D36]",
        icon: <CheckCircle2 className="h-9 w-9 text-[#00865E]" />,
        badge: "green" as const,
        label: "CHECK-IN THÀNH CÔNG",
      };
    if (r === "already")
      return {
        box: "border-[#C99A42] bg-[#FFFAEB] text-[#7B560E]",
        icon: <AlertTriangle className="h-9 w-9 text-[#C99A42]" />,
        badge: "amber" as const,
        label: "ĐÃ CHECK-IN TRƯỚC ĐÓ",
      };
    return {
      box: "border-[#B42318] bg-[#FEF3F2] text-[#7A271A]",
      icon: <XCircle className="h-9 w-9 text-[#B42318]" />,
      badge: "red" as const,
      label: "VÉ KHÔNG HỢP LỆ / CHƯA DUYỆT",
    };
  };

  return (
    <div className="min-h-screen bg-[#F3F8FC] text-[#0A203D]">
      <header className="sticky top-0 z-20 border-b border-[#D9E5F1] bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="text-[#004A98] hover:underline">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <BrandLogo compact />
            <div>
              <p className="text-sm font-extrabold text-[#002B63]">QR Check-in</p>
              <p className="text-[11px] text-[#4B5E76]">{user.email}</p>
            </div>
          </div>
          <Badge variant="navy">{user.role}</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6 space-y-6">
        <div className="grid gap-6 md:grid-cols-12">
          {/* Camera Panel */}
          <div className="rounded-[20px] border border-[#D9E5F1] bg-white p-5 md:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-lg font-extrabold text-[#002B63]">
                Quét mã QR bằng Camera
              </h1>
              {scanning ? (
                <Button variant="danger" size="sm" onClick={stopCamera}>
                  <CameraOff className="h-4 w-4" /> Tắt camera
                </Button>
              ) : (
                <Button variant="emerald" size="sm" onClick={startCamera}>
                  <Camera className="h-4 w-4" /> Bật camera
                </Button>
              )}
            </div>

            <div
              id="qr-reader"
              className="min-h-[260px] overflow-hidden rounded-2xl border border-dashed border-[#A8C1DA] bg-[#F3F8FC] flex items-center justify-center text-xs text-[#647991]"
            >
              {!scanning && (
                <span>Nhấn &ldquo;Bật camera&rdquo; để quét vé điện tử QR</span>
              )}
            </div>

            {camError && (
              <p className="rounded-xl bg-[#FFFAEB] p-3 text-xs text-[#7B560E]">
                {camError}
              </p>
            )}
          </div>

          {/* Manual Search & Result */}
          <div className="space-y-4 md:col-span-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (query.trim()) submitCheckIn({ query: query.trim() });
              }}
              className="rounded-[20px] border border-[#D9E5F1] bg-white p-5 space-y-3"
            >
              <h2 className="text-sm font-bold text-[#002B63]">
                Check-in thủ công (SĐT / Mã đăng ký / Token QR)
              </h2>
              <div className="flex gap-2">
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="REF2027-000001 hoặc 0900000001"
                />
                <Button type="submit" disabled={busy}>
                  <Search className="h-4 w-4" />
                  Check-in
                </Button>
              </div>
              <p className="text-[11px] text-[#647991]">
                Dữ liệu demo: <code>REF2027-000001</code> (chưa check-in) ·{" "}
                <code>REF2027-000003</code> (đã check-in) ·{" "}
                <code>REF2027-000002</code> (chưa duyệt)
              </p>
            </form>

            {lastResult && (() => {
              const tone = resultTone(lastResult.result);
              return (
                <div
                  className={cn(
                    "rounded-[20px] border-2 p-5 shadow-sm transition-all",
                    tone.box
                  )}
                >
                  <div className="flex items-start gap-3">
                    {tone.icon}
                    <div>
                      <Badge variant={tone.badge}>{tone.label}</Badge>
                      <p className="mt-1.5 text-sm font-bold">
                        {lastResult.message}
                      </p>
                    </div>
                  </div>
                  {lastResult.delegate && (
                    <div className="mt-4 space-y-1.5 border-t border-current/15 pt-3 text-xs">
                      <p className="text-base font-extrabold text-[#002B63]">
                        {[lastResult.delegate.academicTitle, lastResult.delegate.fullName]
                          .filter(Boolean)
                          .join(" ")}
                      </p>
                      <p>
                        {lastResult.delegate.position
                          ? `${lastResult.delegate.position} · `
                          : ""}
                        <strong>{lastResult.delegate.organization}</strong>
                      </p>
                      <p>
                        Mã: <strong>{lastResult.delegate.registrationCode}</strong> · Hạng:{" "}
                        <strong>{lastResult.delegate.badgeTier}</strong> · Nhóm:{" "}
                        {DELEGATE_CATEGORY_LABELS[lastResult.delegate.category]?.vi}
                      </p>
                      <p>
                        Phiên:{" "}
                        {lastResult.delegate.attendance
                          .map((a) => ATTENDANCE_OPTION_LABELS[a]?.vi || a)
                          .join(", ")}
                      </p>
                      {lastResult.delegate.checkedInAt && (
                        <p className="font-bold">
                          Giờ check-in: {formatVietnamDateTime(lastResult.delegate.checkedInAt)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Recent Scans */}
        {history.length > 0 && (
          <div className="rounded-[20px] border border-[#D9E5F1] bg-white p-5">
            <h3 className="text-sm font-bold text-[#002B63]">
              Lượt quét gần đây trên thiết bị này
            </h3>
            <div className="mt-3 divide-y divide-[#EEF3F8] text-xs">
              {history.map((h, i) => (
                <div key={i} className="flex items-center justify-between py-2.5">
                  <div>
                    <strong className="text-[#002B63]">
                      {h.delegate?.fullName || "Không hợp lệ"}
                    </strong>{" "}
                    <span className="font-mono text-[#647991]">
                      {h.delegate?.registrationCode || ""}
                    </span>
                  </div>
                  <Badge
                    variant={
                      h.result === "success"
                        ? "green"
                        : h.result === "already"
                        ? "amber"
                        : "red"
                    }
                  >
                    {h.result === "success"
                      ? "Thành công"
                      : h.result === "already"
                      ? "Trùng lặp"
                      : "Không hợp lệ"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

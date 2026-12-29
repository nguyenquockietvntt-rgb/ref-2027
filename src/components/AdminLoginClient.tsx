"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2, Lock } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Button, Input } from "@/components/ui/primitives";

export default function AdminLoginPage({
  nextPath = "/admin",
}: {
  nextPath?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Đăng nhập thất bại.");
        setLoading(false);
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F3F8FC] px-4 py-12">
      <div className="w-full max-w-md rounded-[24px] border border-[#D9E5F1] bg-white p-8 shadow-[0_20px_50px_rgba(0,43,99,0.08)]">
        <div className="flex flex-col items-center text-center">
          <BrandLogo />
          <h1 className="mt-6 flex items-center gap-2 font-display text-2xl font-extrabold text-[#002B63]">
            <Lock className="h-5 w-5 text-[#0077CE]" />
            Đăng nhập Quản trị
          </h1>
          <p className="mt-1 text-xs text-[#4B5E76]">
            Dành cho Ban tổ chức, Lễ tân, Truyền thông &amp; Nhân sự Check-in
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
              Email quản trị
            </label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ref2027.local"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#002B63]">
              Mật khẩu
            </label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-3 text-xs text-[#B42318]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Đăng nhập
          </Button>
        </form>

        <div className="mt-6 rounded-xl border border-[#C99A42]/30 bg-[#FFFAEB] p-3.5 text-[11px] leading-relaxed text-[#7B560E]">
          <p className="font-bold">Tài khoản Demo cục bộ (chỉ dùng khi chưa gắn Supabase Auth):</p>
          <p className="mt-1 font-mono">Super Admin: admin@ref2027.local / Ref2027@AdminDemo!</p>
          <p className="font-mono">Check-in: checkin@ref2027.local / Ref2027@Checkin!</p>
        </div>

        <div className="mt-5 text-center">
          <Link href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-[#004A98] hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}

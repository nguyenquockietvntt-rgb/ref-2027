import crypto from "crypto";
import { cookies } from "next/headers";
import { AdminRole, AdminUserSession } from "./types";
import { getDemoAdminCredentials, getSessionSecret, isSupabaseConfigured } from "./env";
import { createSupabaseAdmin } from "./supabase/server";

export const SESSION_COOKIE_NAME = "ref2027_admin_session";

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createSignedSessionToken(session: AdminUserSession): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12h
  const payload = JSON.stringify({ ...session, exp });
  const payloadB64 = Buffer.from(payload, "utf8").toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySignedSessionToken(token: string): AdminUserSession | null {
  try {
    const [payloadB64, sig] = token.split(".");
    if (!payloadB64 || !sig) return null;
    const expected = signPayload(payloadB64);
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    );
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
      role: decoded.role as AdminRole,
      mode: decoded.mode === "supabase" ? "supabase" : "demo",
    };
  } catch {
    return null;
  }
}

export function generateOpaqueQrToken(): string {
  return "rt_" + crypto.randomBytes(20).toString("hex");
}

export function authenticateDemoUser(
  email: string,
  password: string
): AdminUserSession | null {
  const demo = getDemoAdminCredentials();
  const normalized = email.trim().toLowerCase();

  // Primary Super Admin account from .env / default demo credentials
  if (normalized === demo.email && password === demo.password) {
    return {
      id: "demo-super-admin",
      email: demo.email,
      name: "Quản trị viên Demo (Super Admin)",
      role: "super_admin",
      mode: "demo",
    };
  }
  // Optional check-in staff demo account for RBAC verification
  if (
    normalized === "checkin@ref2027.local" &&
    password === "Ref2027@Checkin!"
  ) {
    return {
      id: "demo-checkin-staff",
      email: "checkin@ref2027.local",
      name: "Nhân sự Check-in (Demo)",
      role: "checkin",
      mode: "demo",
    };
  }
  return null;
}

export async function authenticateAdmin(
  email: string,
  password: string
): Promise<{ session: AdminUserSession | null; error?: string }> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdmin();
    if (!supabase) return { session: null, error: "Supabase chưa sẵn sàng." };
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.user) {
      return { session: null, error: "Email hoặc mật khẩu không chính xác." };
    }
    const { data: profile } = await supabase
      .from("admin_profiles")
      .select("role, full_name, active")
      .eq("id", data.user.id)
      .single();
    if (!profile || !profile.active) {
      return { session: null, error: "Tài khoản chưa được cấp quyền quản trị." };
    }
    return {
      session: {
        id: data.user.id,
        email: data.user.email || email,
        name: profile.full_name,
        role: profile.role as AdminRole,
        mode: "supabase",
      },
    };
  }

  const demoSession = authenticateDemoUser(email, password);
  if (!demoSession) {
    return {
      session: null,
      error: "Email hoặc mật khẩu không đúng (Chế độ Demo cục bộ).",
    };
  }
  return { session: demoSession };
}

export async function getCurrentAdmin(): Promise<AdminUserSession | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;
  return verifySignedSessionToken(raw);
}

export async function requireAdmin(
  allowedRoles?: AdminRole[]
): Promise<{ session: AdminUserSession } | { error: string; status: number }> {
  const session = await getCurrentAdmin();
  if (!session) {
    return { error: "Vui lòng đăng nhập quản trị.", status: 401 };
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      error: "Tài khoản của bạn không có quyền thực hiện thao tác này.",
      status: 403,
    };
  }
  return { session };
}

export function canManageRegistrations(role: AdminRole): boolean {
  return ["super_admin", "organizer", "reception"].includes(role);
}

export function canManageCms(role: AdminRole): boolean {
  return ["super_admin", "organizer", "media"].includes(role);
}

export function canCheckIn(role: AdminRole): boolean {
  return ["super_admin", "organizer", "reception", "checkin"].includes(role);
}

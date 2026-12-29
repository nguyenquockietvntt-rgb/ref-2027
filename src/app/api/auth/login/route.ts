import { NextResponse } from "next/server";
import {
  authenticateAdmin,
  createSignedSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { adminLoginSchema } from "@/lib/validations";
import { checkRateLimit, getRequestIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getRequestIp(req);
  const rl = checkRateLimit(`login:${ip}`, 15, 60_000 * 5);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Thử lại sau ${rl.retryAfterSec} giây.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Thông tin chưa hợp lệ." },
      { status: 400 }
    );
  }

  const res = await authenticateAdmin(parsed.data.email, parsed.data.password);
  if (!res.session) {
    return NextResponse.json(
      { error: res.error || "Đăng nhập thất bại." },
      { status: 401 }
    );
  }

  const token = createSignedSessionToken(res.session);
  const response = NextResponse.json({ user: res.session });
  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" ||
    new URL(req.url).protocol === "https:";
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}

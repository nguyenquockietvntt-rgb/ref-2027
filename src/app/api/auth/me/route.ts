import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getSystemMode } from "@/lib/env";

export async function GET() {
  const user = await getCurrentAdmin();
  return NextResponse.json({
    authenticated: Boolean(user),
    user,
    mode: getSystemMode(),
  });
}

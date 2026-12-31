import { NextResponse } from "next/server";
import { GUEST_COOKIE_NAME } from "@/lib/auth/crypto";
import { buildCookieOptions } from "@/lib/auth/session";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(GUEST_COOKIE_NAME, "", buildCookieOptions(0));
  return response;
}

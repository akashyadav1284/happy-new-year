import { NextResponse } from "next/server";
import { GUEST_COOKIE_NAME } from "@/lib/auth/crypto";
import { buildCookieOptions } from "@/lib/auth/session";

export async function POST(request: Request) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(GUEST_COOKIE_NAME, "", buildCookieOptions(0, request));
  return response;
}

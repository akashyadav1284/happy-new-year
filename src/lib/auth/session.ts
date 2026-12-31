import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  GUEST_COOKIE_NAME,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/auth/crypto";
import { isDatabaseConfigured } from "@/lib/db/mongoose";

export async function getAdminSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token, "admin");
}

export async function getGuestSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(GUEST_COOKIE_NAME)?.value;
  return verifySessionToken(token, "guest");
}

export async function isGuestOrAdminAuthenticated(): Promise<boolean> {
  const [admin, guest] = await Promise.all([
    getAdminSession(),
    getGuestSession(),
  ]);
  return Boolean(admin || guest);
}

export function isGuestGateActive(): boolean {
  return (
    isDatabaseConfigured() || Boolean(process.env.GUEST_INITIAL_CODE?.trim())
  );
}

export async function requireAdmin(): Promise<
  { ok: true; session: SessionPayload } | { ok: false; response: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized. Admin authentication required." },
        { status: 401 }
      ),
    };
  }
  return { ok: true, session };
}

export async function requireGuestOrAdmin(): Promise<
  { ok: true } | { ok: false; response: NextResponse }
> {
  if (!isGuestGateActive()) {
    return { ok: true };
  }
  const authed = await isGuestOrAdminAuthenticated();
  if (!authed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized. Access code required." },
        { status: 401 }
      ),
    };
  }
  return { ok: true };
}

function isHttpsRequest(request?: Request): boolean {
  if (!request) return process.env.NODE_ENV === "production";
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim().toLowerCase() === "https";
  }
  return request.url.startsWith("https://");
}

export function buildCookieOptions(
  maxAgeSeconds = 60 * 60 * 24 * 7,
  request?: Request
) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

import { NextResponse } from "next/server";
import {
  GUEST_COOKIE_NAME,
  createSessionToken,
  verifySecret,
} from "@/lib/auth/crypto";
import { checkRateLimit, getClientIp } from "@/lib/auth/rateLimit";
import { buildCookieOptions } from "@/lib/auth/session";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import { WebsiteSettingsModel } from "@/lib/db/models";
import { ensureDatabaseSeeded } from "@/lib/db/seed";
import { isNonEmptyString } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`guest-login:${ip}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many tries, love. Wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let body: { code?: unknown } = {};
  try {
    body = (await request.json()) as { code?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!isNonEmptyString(body.code, 2, 80)) {
    return NextResponse.json(
      { error: "Please enter our personal access code." },
      { status: 400 }
    );
  }

  const submitted = body.code.trim();
  let verified = false;

  if (isDatabaseConfigured()) {
    try {
      await connectDB();
      await ensureDatabaseSeeded();
      const settings = await WebsiteSettingsModel.findOne({ key: "primary" }).lean();
      if (settings?.guestCodeHash) {
        verified = verifySecret(submitted, settings.guestCodeHash);
      } else if (process.env.GUEST_INITIAL_CODE?.trim()) {
        verified = submitted === process.env.GUEST_INITIAL_CODE.trim();
      }
    } catch {
      return NextResponse.json(
        { error: "Database connection unavailable right now." },
        { status: 503 }
      );
    }
  } else if (process.env.GUEST_INITIAL_CODE?.trim()) {
    verified = submitted === process.env.GUEST_INITIAL_CODE.trim();
  }

  if (!verified) {
    return NextResponse.json(
      { error: "That code doesn't match our secret key. Try again ♡" },
      { status: 401 }
    );
  }

  const token = createSessionToken("guest", "girlfriend", 60 * 60 * 24 * 14);
  if (!token) {
    return NextResponse.json(
      { error: "Server session secret is not configured." },
      { status: 500 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(
    GUEST_COOKIE_NAME,
    token,
    buildCookieOptions(60 * 60 * 24 * 14, request)
  );
  return response;
}

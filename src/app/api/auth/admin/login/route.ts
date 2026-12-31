import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  verifySecret,
} from "@/lib/auth/crypto";
import { checkRateLimit, getClientIp } from "@/lib/auth/rateLimit";
import { buildCookieOptions } from "@/lib/auth/session";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import { AdminModel } from "@/lib/db/models";
import { ensureDatabaseSeeded } from "@/lib/db/seed";
import { isNonEmptyString } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`admin-login:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let body: { password?: unknown } = {};
  try {
    body = (await request.json()) as { password?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!isNonEmptyString(body.password, 4, 200)) {
    return NextResponse.json(
      { error: "Password is required." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "MongoDB Atlas is not configured yet. Add MONGODB_URI to .env.local and run npm run setup.",
      },
      { status: 503 }
    );
  }

  try {
    await connectDB();
    await ensureDatabaseSeeded();

    const admin = await AdminModel.findOne({ username: "admin" }).lean();
    if (!admin || !verifySecret(body.password.trim(), admin.passwordHash)) {
      return NextResponse.json(
        { error: "Incorrect admin password." },
        { status: 401 }
      );
    }

    const token = createSessionToken("admin", admin.username);
    if (!token) {
      return NextResponse.json(
        { error: "SESSION_SECRET is missing or too short on the server." },
        { status: 500 }
      );
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(
      ADMIN_COOKIE_NAME,
      token,
      buildCookieOptions(60 * 60 * 24 * 7, request)
    );
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to verify admin login right now." },
      { status: 500 }
    );
  }
}

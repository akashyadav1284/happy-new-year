import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth/rateLimit";
import { requireGuestOrAdmin } from "@/lib/auth/session";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import { NotificationModel, PersonalReplyModel } from "@/lib/db/models";
import { sanitizeId, sanitizeString } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const auth = await requireGuestOrAdmin();
  if (!auth.ok) return auth.response;

  const ip = getClientIp(request);
  const rl = checkRateLimit(`sub-reply:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Please wait ${rl.retryAfterSec}s before trying again.` },
      { status: 429 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "MongoDB is not configured yet. Set MONGODB_URI to enable live letter delivery.",
      },
      { status: 503 }
    );
  }

  let body: {
    submissionId?: unknown;
    sessionId?: unknown;
    personalReply?: Record<string, unknown>;
  } = {};

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const sessionId = sanitizeId(body.sessionId) || `sess-${Date.now()}`;
  const submissionId =
    sanitizeId(body.submissionId) || `reply-${crypto.randomUUID()}`;
  const reply = body.personalReply ?? {};

  try {
    await connectDB();

    const existing = await PersonalReplyModel.findOne({ submissionId }).lean();
    if (existing) {
      return NextResponse.json({
        ok: true,
        duplicate: true,
        submissionId: existing.submissionId,
        submittedAt: existing.submittedAt,
      });
    }

    const now = new Date();
    await PersonalReplyModel.create({
      submissionId,
      sessionId,
      personalMessage: sanitizeString(reply.personalMessage, 15000),
      newYearWishForMe: sanitizeString(reply.newYearWishForMe, 10000),
      biggestWishForUs2027: sanitizeString(reply.biggestWishForUs2027, 10000),
      neverToldMe: sanitizeString(reply.neverToldMe, 10000),
      improveTogether: sanitizeString(reply.improveTogether, 10000),
      promiseFor2027: sanitizeString(reply.promiseFor2027, 10000),
      favouriteMoment2026: sanitizeString(reply.favouriteMoment2026, 10000),
      messageForFutureSelves: sanitizeString(reply.messageForFutureSelves, 15000),
      isRead: false,
      isFavourite: false,
      submittedAt: now,
    });

    await NotificationModel.create({
      id: `notif-${crypto.randomUUID()}`,
      type: "letter",
      title: "New Personal Letter From Her ♡",
      summary: "She sealed and sent a personal letter to your inbox.",
      referenceId: submissionId,
      isRead: false,
      createdAt: now,
    });

    return NextResponse.json(
      { ok: true, submissionId, submittedAt: now.toISOString() },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to deliver your letter right now." },
      { status: 500 }
    );
  }
}

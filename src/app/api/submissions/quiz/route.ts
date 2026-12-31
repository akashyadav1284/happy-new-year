import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth/rateLimit";
import { requireGuestOrAdmin } from "@/lib/auth/session";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import { NotificationModel, QuizResponseModel } from "@/lib/db/models";
import { sanitizeId, sanitizeString } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const auth = await requireGuestOrAdmin();
  if (!auth.ok) return auth.response;

  const ip = getClientIp(request);
  const rl = checkRateLimit(`sub-quiz:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Please wait ${rl.retryAfterSec}s before submitting again.` },
      { status: 429 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "MongoDB is not configured yet. Set MONGODB_URI to enable live quiz delivery.",
      },
      { status: 503 }
    );
  }

  let body: {
    submissionId?: unknown;
    sessionId?: unknown;
    answers?: unknown;
  } = {};

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const sessionId = sanitizeId(body.sessionId) || `sess-${Date.now()}`;
  const submissionId =
    sanitizeId(body.submissionId) || `quiz-${crypto.randomUUID()}`;

  if (!Array.isArray(body.answers)) {
    return NextResponse.json(
      { error: "Quiz answers array is required." },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const existing = await QuizResponseModel.findOne({ submissionId }).lean();
    if (existing) {
      return NextResponse.json({
        ok: true,
        duplicate: true,
        submissionId: existing.submissionId,
        submittedAt: existing.submittedAt,
      });
    }

    const formattedAnswers = body.answers.slice(0, 100).map((item) => {
      const rec = item as {
        questionId?: unknown;
        questionText?: unknown;
        answer?: unknown;
        skipped?: unknown;
        isCorrectFactual?: unknown;
      };
      const rawAns = rec.answer;
      const selectedOptions = Array.isArray(rawAns)
        ? rawAns.map((v) => sanitizeString(v, 500))
        : [];
      const writtenAnswer = Array.isArray(rawAns)
        ? selectedOptions.join(", ")
        : rawAns !== null && rawAns !== undefined
        ? sanitizeString(String(rawAns), 5000)
        : "";

      return {
        questionId: sanitizeId(rec.questionId) || "unknown",
        questionText: sanitizeString(rec.questionText, 1000),
        selectedOptions,
        writtenAnswer,
        skipped: Boolean(rec.skipped),
        isCorrectFactual:
          typeof rec.isCorrectFactual === "boolean"
            ? rec.isCorrectFactual
            : undefined,
      };
    });

    const now = new Date();
    await QuizResponseModel.create({
      submissionId,
      sessionId,
      answers: formattedAnswers,
      isRead: false,
      isFavourite: false,
      submittedAt: now,
    });

    const answeredCount = formattedAnswers.filter((a) => !a.skipped).length;
    await NotificationModel.create({
      id: `notif-${crypto.randomUUID()}`,
      type: "quiz",
      title: "New Quiz Submission",
      summary: `She answered ${answeredCount} of ${formattedAnswers.length} quiz questions.`,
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
      { error: "Failed to save quiz submission." },
      { status: 500 }
    );
  }
}

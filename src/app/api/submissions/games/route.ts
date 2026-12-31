import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireGuestOrAdmin } from "@/lib/auth/session";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import { GameResponseModel, NotificationModel } from "@/lib/db/models";
import { clampNumber, sanitizeId, sanitizeString } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const auth = await requireGuestOrAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "local-preview" });
  }

  let body: {
    sessionId?: unknown;
    gamePreferences?: {
      catchHeartHighScore?: unknown;
      memoryMatchBestMoves?: unknown;
      connectHeartsCompleted?: unknown;
      thisOrThatChoices?: unknown;
    };
  } = {};

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const sessionId = sanitizeId(body.sessionId) || `sess-${Date.now()}`;
  const prefs = body.gamePreferences ?? {};
  const submissionId = `game-${sessionId}`;

  try {
    await connectDB();
    const choices = Array.isArray(prefs.thisOrThatChoices)
      ? prefs.thisOrThatChoices.slice(0, 50).map((c) => {
          const item = c as Record<string, unknown>;
          return {
            promptId: sanitizeId(item.promptId),
            promptLabel: sanitizeString(item.promptLabel, 300),
            chosenOption: sanitizeString(item.chosenOption, 200),
            chosenAt: sanitizeString(item.chosenAt, 60) || new Date().toISOString(),
          };
        })
      : [];

    const existing = await GameResponseModel.findOne({ submissionId }).lean();
    await GameResponseModel.updateOne(
      { submissionId },
      {
        $set: {
          sessionId,
          catchHeartHighScore: clampNumber(prefs.catchHeartHighScore, 0, 9999, 0),
          memoryMatchBestMoves:
            prefs.memoryMatchBestMoves !== null &&
            prefs.memoryMatchBestMoves !== undefined
              ? clampNumber(prefs.memoryMatchBestMoves, 1, 999, 12)
              : null,
          connectHeartsCompleted: Boolean(prefs.connectHeartsCompleted),
          thisOrThatChoices: choices,
          submittedAt: new Date(),
        },
        $setOnInsert: { isRead: false },
      },
      { upsert: true }
    );

    if (!existing && choices.length > 0) {
      await NotificationModel.create({
        id: `notif-${crypto.randomUUID()}`,
        type: "game",
        title: "Mini-Game Choices Saved",
        summary: `She saved ${choices.length} This-or-That romantic preferences.`,
        referenceId: submissionId,
        isRead: false,
        createdAt: new Date(),
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to save game preferences." },
      { status: 500 }
    );
  }
}

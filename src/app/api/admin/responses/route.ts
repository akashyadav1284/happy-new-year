import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import {
  BucketListModel,
  GameResponseModel,
  NotificationModel,
  PersonalReplyModel,
  QuizResponseModel,
  WishModel,
} from "@/lib/db/models";
import { sanitizeId, sanitizeString } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "MONGODB_URI is not configured." },
      { status: 503 }
    );
  }

  try {
    await connectDB();
    const [
      quizResponses,
      personalReplies,
      gameResponses,
      bucketList,
      guestWishes,
      notifications,
    ] = await Promise.all([
      QuizResponseModel.find().sort({ submittedAt: -1 }).lean(),
      PersonalReplyModel.find().sort({ submittedAt: -1 }).lean(),
      GameResponseModel.find().sort({ submittedAt: -1 }).lean(),
      BucketListModel.find({
        $or: [{ selectedByGuest: true }, { isCustom: true }],
      })
        .sort({ createdAt: -1 })
        .lean(),
      WishModel.find({ submittedByGuest: true }).sort({ createdAt: -1 }).lean(),
      NotificationModel.find().sort({ createdAt: -1 }).limit(50).lean(),
    ]);

    return NextResponse.json({
      quizResponses,
      personalReplies,
      gameResponses,
      bucketList,
      guestWishes,
      notifications,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load responses." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "MONGODB_URI is not configured." },
      { status: 503 }
    );
  }

  let body: {
    target?: unknown;
    id?: unknown;
    isRead?: unknown;
    isFavourite?: unknown;
  } = {};

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const target = sanitizeString(body.target, 50);
  const id = sanitizeId(body.id);

  await connectDB();

  if (target === "mark-all-notifications-read") {
    await NotificationModel.updateMany({}, { $set: { isRead: true } });
    return NextResponse.json({ ok: true });
  }

  const updates: Record<string, boolean> = {};
  if (typeof body.isRead === "boolean") updates.isRead = body.isRead;
  if (typeof body.isFavourite === "boolean") updates.isFavourite = body.isFavourite;

  if (target === "quiz" && id) {
    await QuizResponseModel.updateOne({ submissionId: id }, { $set: updates });
    return NextResponse.json({ ok: true });
  }

  if (target === "reply" && id) {
    await PersonalReplyModel.updateOne({ submissionId: id }, { $set: updates });
    return NextResponse.json({ ok: true });
  }

  if (target === "game" && id) {
    await GameResponseModel.updateOne({ submissionId: id }, { $set: updates });
    return NextResponse.json({ ok: true });
  }

  if (target === "notification" && id) {
    await NotificationModel.updateOne({ id }, { $set: updates });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid update target." }, { status: 400 });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "MONGODB_URI is not configured." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const target = sanitizeString(searchParams.get("target"), 40);
  const id = sanitizeId(searchParams.get("id"));

  if (!id) {
    return NextResponse.json({ error: "Missing id." }, { status: 400 });
  }

  await connectDB();

  if (target === "quiz") {
    await QuizResponseModel.deleteOne({ submissionId: id });
    return NextResponse.json({ ok: true });
  }

  if (target === "reply") {
    await PersonalReplyModel.deleteOne({ submissionId: id });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid delete target." }, { status: 400 });
}

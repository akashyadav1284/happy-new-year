import { NextResponse } from "next/server";
import { getAssetManifest } from "@/lib/assets/manifest";
import { requireAdmin } from "@/lib/auth/session";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import {
  BucketListModel,
  GameResponseModel,
  MemoryModel,
  NotificationModel,
  PersonalReplyModel,
  QuizQuestionModel,
  QuizResponseModel,
  WishModel,
} from "@/lib/db/models";
import { ensureDatabaseSeeded } from "@/lib/db/seed";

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
    await ensureDatabaseSeeded();

    const [
      memoriesCount,
      quizCount,
      quizResponsesCount,
      unreadQuizCount,
      repliesCount,
      unreadRepliesCount,
      wishesCount,
      selectedBucketCount,
      gameResponsesCount,
      unreadNotificationsCount,
      recentNotifications,
    ] = await Promise.all([
      MemoryModel.countDocuments(),
      QuizQuestionModel.countDocuments(),
      QuizResponseModel.countDocuments(),
      QuizResponseModel.countDocuments({ isRead: false }),
      PersonalReplyModel.countDocuments(),
      PersonalReplyModel.countDocuments({ isRead: false }),
      WishModel.countDocuments(),
      BucketListModel.countDocuments({ selectedByGuest: true }),
      GameResponseModel.countDocuments(),
      NotificationModel.countDocuments({ isRead: false }),
      NotificationModel.find().sort({ createdAt: -1 }).limit(20).lean(),
    ]);

    const manifest = getAssetManifest();

    return NextResponse.json({
      stats: {
        memoriesCount,
        quizCount,
        quizResponsesCount,
        unreadQuizCount,
        repliesCount,
        unreadRepliesCount,
        wishesCount,
        selectedBucketCount,
        gameResponsesCount,
        unreadNotificationsCount,
        localAssetsCount: manifest.totalCount,
      },
      notifications: recentNotifications,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load admin overview." },
      { status: 500 }
    );
  }
}

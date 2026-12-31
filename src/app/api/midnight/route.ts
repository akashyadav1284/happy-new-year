import { NextResponse } from "next/server";
import { UNIVERSE_CONFIG } from "@/config/universe.config";
import { resolveMediaUrl } from "@/lib/assets/manifest";
import { requireGuestOrAdmin } from "@/lib/auth/session";
import { getDefaultCustomisation } from "@/lib/content/universeServerLoader";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import { MemoryModel, WebsiteSettingsModel } from "@/lib/db/models";

/**
 * Authoritative Server Clock + Midnight Surprise Unlock Endpoint.
 * Targets 1 January 2027, 12:00 AM IST (Asia/Kolkata).
 * Never caches responses publicly and never reveals secret midnight content
 * until server clock crosses midnight or Admin Preview is enabled.
 */
export async function GET() {
  const auth = await requireGuestOrAdmin();
  if (!auth.ok) return auth.response;

  const targetIso = UNIVERSE_CONFIG.newYear.countdownTargetIso;
  const targetMs = new Date(targetIso).getTime();
  const serverNowMs = Date.now();
  const naturalUnlocked = !Number.isNaN(targetMs) && serverNowMs >= targetMs;

  const defaults = getDefaultCustomisation();
  let adminPreviewMidnight = false;
  let surpriseMessage = defaults.midnightSurpriseMessage;
  let surprisePhotoSrc = defaults.midnightSurprisePhotoSrc;

  if (isDatabaseConfigured()) {
    try {
      await connectDB();
      const [settings, firstMem] = await Promise.all([
        WebsiteSettingsModel.findOne({ key: "primary" })
          .select(
            "adminPreviewMidnight midnightSurpriseMessage midnightSurprisePhotoPath"
          )
          .lean(),
        MemoryModel.findOne({ enabled: true }).sort({ order: 1 }).lean(),
      ]);

      if (settings) {
        adminPreviewMidnight = Boolean(settings.adminPreviewMidnight);
        if (settings.midnightSurpriseMessage) {
          surpriseMessage = settings.midnightSurpriseMessage;
        }
        if (settings.midnightSurprisePhotoPath) {
          surprisePhotoSrc = resolveMediaUrl(settings.midnightSurprisePhotoPath);
        } else if (firstMem?.assetPath) {
          surprisePhotoSrc = resolveMediaUrl(firstMem.assetPath);
        }
      }
    } catch {
      // Graceful fallback
    }
  }

  const unlocked = naturalUnlocked || adminPreviewMidnight;

  return NextResponse.json(
    {
      serverNowMs,
      targetIso,
      timezone: "Asia/Kolkata",
      unlocked,
      naturalUnlocked,
      adminPreviewMidnight,
      surprise: unlocked
        ? {
            message: surpriseMessage,
            photoSrc: surprisePhotoSrc,
          }
        : null,
    },
    {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
      },
    }
  );
}

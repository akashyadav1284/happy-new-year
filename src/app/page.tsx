import fs from "node:fs";
import path from "node:path";
import { Suspense } from "react";
import { connection } from "next/server";
import { GuestAccessGate } from "@/components/GuestAccessGate";
import { UniverseExperience } from "@/components/UniverseExperience";
import {
  isGuestGateActive,
  isGuestOrAdminAuthenticated,
} from "@/lib/auth/session";
import {
  getDefaultCustomisation,
  loadUniverseForViewer,
} from "@/lib/content/universeServerLoader";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import { WebsiteSettingsModel } from "@/lib/db/models";
import { ensureDatabaseSeeded } from "@/lib/db/seed";

function publicAssetExists(publicPath: string): boolean {
  if (!publicPath || publicPath.startsWith("/api/media/")) return false;
  const relativePath = publicPath.replace(/^\/+/, "");
  if (!relativePath) return false;
  return fs.existsSync(path.join(process.cwd(), "public", relativePath));
}

async function UniverseHomeContent() {
  await connection();
  const gateActive = isGuestGateActive();
  const authenticated = await isGuestOrAdminAuthenticated();

  if (gateActive && !authenticated) {
    let siteTitle = "Our Universe 2027";
    let girlfriendName = "My Love";

    if (isDatabaseConfigured()) {
      try {
        await connectDB();
        await ensureDatabaseSeeded();
        const settings = await WebsiteSettingsModel.findOne({ key: "primary" })
          .select("siteTitle girlfriendName")
          .lean<{ siteTitle?: string; girlfriendName?: string } | null>();
        if (settings?.siteTitle) siteTitle = settings.siteTitle;
        if (settings?.girlfriendName) girlfriendName = settings.girlfriendName;
      } catch {
        const defaults = getDefaultCustomisation();
        siteTitle = defaults.siteTitle;
        girlfriendName = defaults.girlfriendName;
      }
    }

    return (
      <GuestAccessGate siteTitle={siteTitle} girlfriendName={girlfriendName} />
    );
  }

  const { dbConfigured, content, phase3Content, customisation } =
    await loadUniverseForViewer();

  const hasCustomAudioFile =
    content.music.audioSrc.startsWith("/api/media/") ||
    publicAssetExists(content.music.audioSrc);
  const hasCoverArt =
    content.music.coverArtSrc.startsWith("/api/media/") ||
    publicAssetExists(content.music.coverArtSrc);
  const hasPageTurnSfx =
    content.music.pageTurnSfxSrc.startsWith("/api/media/") ||
    publicAssetExists(content.music.pageTurnSfxSrc);

  return (
    <UniverseExperience
      content={content}
      phase3Content={phase3Content}
      hasCustomAudioFile={hasCustomAudioFile}
      hasCoverArt={hasCoverArt}
      hasPageTurnSfx={hasPageTurnSfx}
      dbConfigured={dbConfigured}
      customisation={customisation}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh w-full bg-[#261327] flex items-center justify-center text-[#FFE4EF] font-serif italic text-lg">
          Opening our universe...
        </div>
      }
    >
      <UniverseHomeContent />
    </Suspense>
  );
}

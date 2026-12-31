import {
  DEFAULT_FINALE_FINAL_MESSAGE,
  UNIVERSE_CONFIG,
} from "@/config/universe.config";
import { resolveMediaUrl } from "@/lib/assets/manifest";
import {
  getLocalContentSync,
  getPhase3ContentSync,
} from "@/lib/content/contentProvider";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import {
  BucketListModel,
  GiftMessageModel,
  LoveLetterModel,
  MemoryModel,
  OpenWhenModel,
  QuizQuestionModel,
  ScratchCardModel,
  WebsiteSettingsModel,
  WishModel,
} from "@/lib/db/models";
import { ensureDatabaseSeeded } from "@/lib/db/seed";
import type { UniverseContentBundle } from "@/types/content";
import type { Phase3ContentBundle } from "@/types/phase3";

export interface SiteCustomisation {
  girlfriendName: string;
  authorName: string;
  siteTitle: string;
  welcomeGreeting: string;
  welcomeSubtitle: string;
  newYearQuote: string;
  newYearCelebrationHeading: string;
  newYearCelebrationLines: string[];
  heroTitle: string;
  heroSubtitle: string;
  relationshipStartDate: string;
  finalCelebrationMessage: string;
  finaleFinalMessage: string;
  midnightSurpriseMessage: string;
  midnightSurprisePhotoSrc: string;
  midnightSurprisePhotoPath: string;
  certificateQuote: string;
  certificatePhotoSrc: string;
  certificatePhotoPath: string;
  adminPreviewMidnight: boolean;
  serverNowMs: number;
  gameMessages: {
    catchHeartWin: string;
    memoryMatchWin: string;
    connectHeartsReveal: string;
  };
  music: {
    enabled: boolean;
    audioSrc: string;
    coverArtSrc: string;
    pageTurnSfxSrc: string;
    title: string;
    artist: string;
    volume: number;
    loop: boolean;
  };
}

export interface LoadedUniversePayload {
  dbConfigured: boolean;
  content: UniverseContentBundle;
  phase3Content: Phase3ContentBundle;
  customisation: SiteCustomisation;
}

export function getDefaultCustomisation(): SiteCustomisation {
  const local = getLocalContentSync();
  const targetMs = new Date(UNIVERSE_CONFIG.newYear.countdownTargetIso).getTime();
  const serverNow = Date.now();
  const unlockedByClock = !Number.isNaN(targetMs) && serverNow >= targetMs;
  const localMidnightAllowed = unlockedByClock;

  return {
    girlfriendName: UNIVERSE_CONFIG.partner.girlfriendName,
    authorName: UNIVERSE_CONFIG.partner.authorName,
    siteTitle: UNIVERSE_CONFIG.meta.siteTitle,
    welcomeGreeting: UNIVERSE_CONFIG.unlock.greetingPrefix,
    welcomeSubtitle: UNIVERSE_CONFIG.unlock.subtitle,
    newYearQuote: UNIVERSE_CONFIG.newYear.preMidnightQuote,
    newYearCelebrationHeading: UNIVERSE_CONFIG.newYear.celebrationHeadingPrefix,
    newYearCelebrationLines: [...UNIVERSE_CONFIG.newYear.celebrationLines],
    heroTitle: UNIVERSE_CONFIG.hero.heading,
    heroSubtitle: UNIVERSE_CONFIG.hero.subtitle,
    relationshipStartDate: "2026-01-01",
    finalCelebrationMessage: "There's still one last surprise waiting for you, Baby...",
    finaleFinalMessage: DEFAULT_FINALE_FINAL_MESSAGE,
    midnightSurpriseMessage: localMidnightAllowed
      ? "At the very first breath of 2027, my quietest prayer is still your happiness, your warmth, and a lifetime of new years side by side. Happy Midnight, Meri Guddu! ❤️"
      : "",
    midnightSurprisePhotoSrc: localMidnightAllowed
      ? local.memories[0]?.src ?? ""
      : "",
    midnightSurprisePhotoPath: "",
    certificateQuote:
      "Out of billions of people, in this lifetime and every other, my heart chooses you.",
    certificatePhotoSrc: local.memories[0]?.src ?? "",
    certificatePhotoPath: "",
    adminPreviewMidnight: false,
    serverNowMs: serverNow,
    gameMessages: {
      catchHeartWin:
        "Even if you missed a few, mine already belongs completely to you. ♡",
      memoryMatchWin: "You remember every little piece of us! ♡",
      connectHeartsReveal: `${UNIVERSE_CONFIG.partner.authorName} ♡ ${UNIVERSE_CONFIG.partner.girlfriendName}`,
    },
    music: {
      enabled: true,
      audioSrc: local.music.audioSrc,
      coverArtSrc: local.music.coverArtSrc,
      pageTurnSfxSrc: local.music.pageTurnSfxSrc,
      title: local.music.title,
      artist: local.music.artist,
      volume: local.music.defaultVolume,
      loop: true,
    },
  };
}

export async function loadUniverseForViewer(): Promise<LoadedUniversePayload> {
  const fallbackContent = getLocalContentSync();
  const fallbackPhase3 = getPhase3ContentSync();
  const fallbackCustom = getDefaultCustomisation();

  if (!isDatabaseConfigured()) {
    return {
      dbConfigured: false,
      content: fallbackContent,
      phase3Content: fallbackPhase3,
      customisation: fallbackCustom,
    };
  }

  try {
    await connectDB();
    await ensureDatabaseSeeded();

    const [
      settings,
      memories,
      loveLetter,
      quizQuestions,
      wishes,
      scratchCards,
      openWhen,
      giftMessage,
      bucketList,
    ] = await Promise.all([
      WebsiteSettingsModel.findOne({ key: "primary" }).lean(),
      MemoryModel.find({ enabled: true }).sort({ order: 1 }).lean(),
      LoveLetterModel.findOne({ isDraft: false }).lean(),
      QuizQuestionModel.find({ enabled: true }).sort({ order: 1 }).lean(),
      WishModel.find({ enabled: true }).sort({ number: 1 }).lean(),
      ScratchCardModel.find({ enabled: true }).sort({ order: 1 }).lean(),
      OpenWhenModel.find({ enabled: true }).sort({ order: 1 }).lean(),
      GiftMessageModel.findOne().lean(),
      BucketListModel.find({ enabled: true }).sort({ createdAt: 1 }).lean(),
    ]);

    const resolvedMusicSrc = settings?.musicSettings?.selectedAssetPath
      ? resolveMediaUrl(settings.musicSettings.selectedAssetPath)
      : fallbackContent.music.audioSrc;

    const resolvedCoverSrc = settings?.musicSettings?.coverAssetPath
      ? resolveMediaUrl(settings.musicSettings.coverAssetPath)
      : fallbackContent.music.coverArtSrc;

    const resolvedSfxSrc = settings?.musicSettings?.pageTurnAssetPath
      ? resolveMediaUrl(settings.musicSettings.pageTurnAssetPath)
      : fallbackContent.music.pageTurnSfxSrc;

    const targetMs = new Date(UNIVERSE_CONFIG.newYear.countdownTargetIso).getTime();
    const localMidnightAllowed = !Number.isNaN(targetMs) && Date.now() >= targetMs;
    const midnightUnlockedNow =
      localMidnightAllowed || Boolean(settings?.adminPreviewMidnight);

    const customisation: SiteCustomisation = {
      girlfriendName: settings?.girlfriendName || fallbackCustom.girlfriendName,
      authorName: settings?.authorName || fallbackCustom.authorName,
      siteTitle: settings?.siteTitle || fallbackCustom.siteTitle,
      welcomeGreeting:
        settings?.welcomeGreeting || fallbackCustom.welcomeGreeting,
      welcomeSubtitle:
        settings?.welcomeSubtitle || fallbackCustom.welcomeSubtitle,
      newYearQuote: settings?.newYearQuote || fallbackCustom.newYearQuote,
      newYearCelebrationHeading:
        settings?.newYearCelebrationHeading ||
        fallbackCustom.newYearCelebrationHeading,
      newYearCelebrationLines:
        settings?.newYearCelebrationLines?.length
          ? settings.newYearCelebrationLines
          : fallbackCustom.newYearCelebrationLines,
      heroTitle: settings?.heroTitle || fallbackCustom.heroTitle,
      heroSubtitle: settings?.heroSubtitle || fallbackCustom.heroSubtitle,
      relationshipStartDate:
        settings?.relationshipStartDate || fallbackCustom.relationshipStartDate,
      finalCelebrationMessage:
        settings?.finalCelebrationMessage ||
        fallbackCustom.finalCelebrationMessage,
      finaleFinalMessage:
        settings?.finaleFinalMessage || fallbackCustom.finaleFinalMessage,
      midnightSurpriseMessage: midnightUnlockedNow
        ? settings?.midnightSurpriseMessage ||
          "At the very first breath of 2027, my quietest prayer is still your happiness, your warmth, and a lifetime of new years side by side. Happy Midnight, Meri Guddu! ❤️"
        : "",
      midnightSurprisePhotoSrc: midnightUnlockedNow
        ? settings?.midnightSurprisePhotoPath
          ? resolveMediaUrl(settings.midnightSurprisePhotoPath)
          : memories[0]
          ? resolveMediaUrl(memories[0].assetPath)
          : fallbackContent.memories[0]?.src ?? ""
        : "",
      midnightSurprisePhotoPath: settings?.midnightSurprisePhotoPath || "",
      certificateQuote:
        settings?.certificateQuote || fallbackCustom.certificateQuote,
      certificatePhotoSrc: settings?.certificatePhotoPath
        ? resolveMediaUrl(settings.certificatePhotoPath)
        : memories[0]
        ? resolveMediaUrl(memories[0].assetPath)
        : fallbackCustom.certificatePhotoSrc,
      certificatePhotoPath: settings?.certificatePhotoPath || "",
      adminPreviewMidnight: Boolean(settings?.adminPreviewMidnight),
      serverNowMs: Date.now(),
      gameMessages: {
        catchHeartWin:
          settings?.gameMessages?.catchHeartWin ||
          fallbackCustom.gameMessages.catchHeartWin,
        memoryMatchWin:
          settings?.gameMessages?.memoryMatchWin ||
          fallbackCustom.gameMessages.memoryMatchWin,
        connectHeartsReveal:
          settings?.gameMessages?.connectHeartsReveal ||
          fallbackCustom.gameMessages.connectHeartsReveal,
      },
      music: {
        enabled: settings?.musicSettings?.enabled ?? true,
        audioSrc: resolvedMusicSrc,
        coverArtSrc: resolvedCoverSrc,
        pageTurnSfxSrc: resolvedSfxSrc,
        title: settings?.musicSettings?.title || fallbackCustom.music.title,
        artist: settings?.musicSettings?.artist || fallbackCustom.music.artist,
        volume: settings?.musicSettings?.volume ?? fallbackCustom.music.volume,
        loop: settings?.musicSettings?.loop ?? true,
      },
    };

    const content: UniverseContentBundle = {
      memories:
        memories.length > 0
          ? memories.map((m) => ({
              id: m.id,
              src: resolveMediaUrl(m.assetPath),
              title: m.title,
              date: m.date,
              caption: m.caption,
              description: m.description,
              quote: m.quote,
              hiddenMessage: m.hiddenMessage,
              aspectRatio: m.aspectRatio || 1,
              order: m.order,
            }))
          : fallbackContent.memories,
      loveLetter: loveLetter
        ? {
            id: loveLetter.id,
            chapterTitle: loveLetter.chapterTitle,
            envelopePrompt: loveLetter.envelopePrompt,
            body: loveLetter.body,
            signature: loveLetter.signature,
          }
        : fallbackContent.loveLetter,
      music: {
        id: fallbackContent.music.id,
        title: customisation.music.title,
        artist: customisation.music.artist,
        audioSrc: customisation.music.audioSrc,
        coverArtSrc: customisation.music.coverArtSrc,
        pageTurnSfxSrc: customisation.music.pageTurnSfxSrc,
        defaultVolume: customisation.music.volume,
      },
      quotes: settings?.chapterHeadings
        ? {
            storyTransitionHeading:
              settings.chapterHeadings.storyTransitionHeading ||
              fallbackContent.quotes.storyTransitionHeading,
            storyTransitionSubtitle:
              settings.chapterHeadings.storyTransitionSubtitle ||
              fallbackContent.quotes.storyTransitionSubtitle,
            galleryTitle:
              settings.chapterHeadings.galleryTitle ||
              fallbackContent.quotes.galleryTitle,
            bookChapterTitle:
              settings.chapterHeadings.bookChapterTitle ||
              fallbackContent.quotes.bookChapterTitle,
            bookCoverTitle:
              settings.chapterHeadings.bookCoverTitle ||
              fallbackContent.quotes.bookCoverTitle,
            bookCoverYears:
              settings.chapterHeadings.bookCoverYears ||
              fallbackContent.quotes.bookCoverYears,
            phase2EndingTitle:
              settings.chapterHeadings.phase2EndingTitle ||
              fallbackContent.quotes.phase2EndingTitle,
            phase2EndingSubtitle:
              settings.chapterHeadings.phase2EndingSubtitle ||
              fallbackContent.quotes.phase2EndingSubtitle,
            phase2EndingCta:
              settings.chapterHeadings.phase2EndingCta ||
              fallbackContent.quotes.phase2EndingCta,
            romanticQuotes:
              settings.romanticQuotes?.length
                ? settings.romanticQuotes
                : fallbackContent.quotes.romanticQuotes,
          }
        : fallbackContent.quotes,
    };

    const phase3Content: Phase3ContentBundle = {
      quizQuestions:
        quizQuestions.length > 0
          ? quizQuestions.map((q) => ({
              id: q.id,
              order: q.order,
              type: q.type as Phase3ContentBundle["quizQuestions"][number]["type"],
              prompt: q.prompt,
              hint: q.hint || undefined,
              placeholder: q.placeholder || undefined,
              options: q.options?.length
                ? q.options.map((o) => ({
                    id: String(o.id),
                    label: String(o.label),
                    ...(o.emoji ? { emoji: String(o.emoji) } : {}),
                  }))
                : undefined,
              photoSrc: q.photoAssetPath
                ? resolveMediaUrl(q.photoAssetPath)
                : undefined,
              blankParts: q.blankParts?.length ? [...q.blankParts] : undefined,
              blankCount: q.blankCount || undefined,
              pair:
                q.pair?.length === 2
                  ? [
                      {
                        id: String(q.pair[0].id),
                        label: String(q.pair[0].label),
                        ...(q.pair[0].emoji ? { emoji: String(q.pair[0].emoji) } : {}),
                      },
                      {
                        id: String(q.pair[1].id),
                        label: String(q.pair[1].label),
                        ...(q.pair[1].emoji ? { emoji: String(q.pair[1].emoji) } : {}),
                      },
                    ]
                  : undefined,
              isFactual: Boolean(q.isFactual),
              correctAnswer:
                q.correctAnswer !== null && q.correctAnswer !== undefined
                  ? Array.isArray(q.correctAnswer)
                    ? q.correctAnswer.map(String)
                    : String(q.correctAnswer)
                  : undefined,
              reactionNote: q.reactionNote || undefined,
            }))
          : fallbackPhase3.quizQuestions,
      thisOrThatPrompts: fallbackPhase3.thisOrThatPrompts,
      wishes27:
        wishes.length > 0
          ? wishes.map((w) => ({
              id: w.id,
              number: w.number,
              text: w.text,
              x: w.x,
              z: w.z,
            }))
          : fallbackPhase3.wishes27,
      scratchRewards:
        scratchCards.length > 0
          ? scratchCards.map((s) => ({
              id: s.id,
              order: s.order,
              title: s.title,
              subtitle: s.subtitle,
              emoji: s.emoji,
            }))
          : fallbackPhase3.scratchRewards,
      giftBox: giftMessage
        ? {
            quote: String(giftMessage.quote),
            roses: (giftMessage.roses ?? []).map((r) => ({
              id: String(r.id),
              label: String(r.label),
              reason: String(r.reason),
            })),
          }
        : fallbackPhase3.giftBox,
      openWhenLetters:
        openWhen.length > 0
          ? openWhen.map((o) => ({
              id: o.id,
              title: o.title,
              promptTag: o.promptTag,
              body: o.body,
              signature: o.signature,
              accentColor: o.accentColor,
              animationStyle:
                o.animationStyle as Phase3ContentBundle["openWhenLetters"][number]["animationStyle"],
            }))
          : fallbackPhase3.openWhenLetters,
      bucketListItems:
        bucketList.length > 0
          ? bucketList.map((b) => ({
              id: b.id,
              title: b.title,
              category: b.category,
              isCustom: b.isCustom,
              selectedByGuest: Boolean(b.selectedByGuest),
            }))
          : fallbackPhase3.bucketListItems,
    };

    return {
      dbConfigured: true,
      content,
      phase3Content,
      customisation,
    };
  } catch {
    return {
      dbConfigured: false,
      content: fallbackContent,
      phase3Content: fallbackPhase3,
      customisation: fallbackCustom,
    };
  }
}

import { UNIVERSE_CONFIG } from "@/config/universe.config";
import { MEMORIES_DATA } from "@/data/memories.data";
import { LOVE_LETTER_DATA } from "@/data/loveLetter.data";
import { MUSIC_DATA } from "@/data/music.data";
import { QUOTES_DATA } from "@/data/quotes.data";
import { QUIZ_QUESTIONS_DATA } from "@/data/quiz.data";
import { WISHES_27_DATA } from "@/data/wishes27.data";
import { SCRATCH_REWARDS_DATA } from "@/data/scratchCards.data";
import { GIFT_BOX_DATA } from "@/data/giftBox.data";
import { OPEN_WHEN_LETTERS_DATA } from "@/data/openWhen.data";
import { BUCKET_LIST_DATA } from "@/data/bucketList.data";
import { hashSecret } from "@/lib/auth/crypto";
import { connectDB } from "@/lib/db/mongoose";
import {
  AdminModel,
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

const globalForSeed = globalThis as typeof globalThis & {
  __universeSeeded?: boolean;
  __universeSeedPromise?: Promise<void> | null;
};

/**
 * Seeds default Phase 1–3 content ONLY when each collection is empty.
 * Never overwrites existing customised data or credentials.
 */
export async function ensureDatabaseSeeded(): Promise<void> {
  if (globalForSeed.__universeSeeded) return;
  if (globalForSeed.__universeSeedPromise) {
    return globalForSeed.__universeSeedPromise;
  }

  const run = async () => {
    await connectDB();

    // 1. Admin credentials (if none exist and initial password env is provided)
    const adminCount = await AdminModel.countDocuments();
    if (adminCount === 0) {
      const initialAdminPw = process.env.ADMIN_INITIAL_PASSWORD?.trim();
      if (initialAdminPw) {
        await AdminModel.create({
          username: "admin",
          passwordHash: hashSecret(initialAdminPw),
          updatedAt: new Date(),
        });
      }
    }

    // 2. WebsiteSettings
    const settingsCount = await WebsiteSettingsModel.countDocuments();
    if (settingsCount === 0) {
      const initialGuestCode = process.env.GUEST_INITIAL_CODE?.trim();
      await WebsiteSettingsModel.create({
        key: "primary",
        girlfriendName: UNIVERSE_CONFIG.partner.girlfriendName,
        authorName: UNIVERSE_CONFIG.partner.authorName,
        siteTitle: UNIVERSE_CONFIG.meta.siteTitle,
        welcomeGreeting: `${UNIVERSE_CONFIG.unlock.greetingPrefix} ${UNIVERSE_CONFIG.partner.girlfriendName} ♡`,
        welcomeSubtitle: UNIVERSE_CONFIG.unlock.subtitle,
        newYearQuote: UNIVERSE_CONFIG.newYear.preMidnightQuote,
        newYearCelebrationHeading: `${UNIVERSE_CONFIG.newYear.celebrationHeadingPrefix} ${UNIVERSE_CONFIG.partner.girlfriendName}`,
        newYearCelebrationLines: [...UNIVERSE_CONFIG.newYear.celebrationLines],
        heroTitle: UNIVERSE_CONFIG.hero.heading,
        heroSubtitle: UNIVERSE_CONFIG.hero.subtitle,
        relationshipStartDate: "2026-01-01",
        finalCelebrationMessage:
          "There's still one last surprise waiting for you...",
        finaleFinalMessage:
          "My Love,\n\nAnother year begins, and once again, the person\nI want beside me is you.\n\nI hope 2027 brings you everything you have been\nworking for, everything you have been praying for,\nand every happiness your heart deserves.\n\nI want to see you achieve your dreams, celebrate\nyour victories and smile even on ordinary days.\n\nI want more late-night conversations, more silly\narguments, more unexpected adventures and countless\nlittle moments that belong only to us.\n\nThere will be days when things aren't perfect,\nbut I hope we always find our way back to each other.\n\nThank you for being a beautiful part of my life.\n\nIf I had to choose again, in another year,\nin another lifetime, I would still choose you.\n\nHappy New Year, my favourite person.\n\nForever yours,\nAkash ♡",
        midnightSurpriseMessage:
          "At the very first breath of 2027, my quietest prayer is still your happiness, your warmth, and a lifetime of new years side by side. Happy Midnight, My Love ♡",
        midnightSurprisePhotoPath: "",
        certificateQuote:
          "Out of billions of people, in this lifetime and every other, my heart chooses you.",
        certificatePhotoPath: "",
        adminPreviewMidnight: false,
        chapterHeadings: {
          storyTransitionHeading: QUOTES_DATA.storyTransitionHeading,
          storyTransitionSubtitle: QUOTES_DATA.storyTransitionSubtitle,
          galleryTitle: QUOTES_DATA.galleryTitle,
          bookChapterTitle: QUOTES_DATA.bookChapterTitle,
          bookCoverTitle: QUOTES_DATA.bookCoverTitle,
          bookCoverYears: QUOTES_DATA.bookCoverYears,
          loveLetterTitle: LOVE_LETTER_DATA.chapterTitle,
          phase2EndingTitle: QUOTES_DATA.phase2EndingTitle,
          phase2EndingSubtitle: QUOTES_DATA.phase2EndingSubtitle,
          phase2EndingCta: QUOTES_DATA.phase2EndingCta,
        },
        romanticQuotes: [...QUOTES_DATA.romanticQuotes],
        gameMessages: {
          catchHeartWin:
            "Even if you missed a few, mine already belongs completely to you. ♡",
          memoryMatchWin: "You remember every little piece of us! ♡",
          connectHeartsReveal: `${UNIVERSE_CONFIG.partner.authorName} ♡ ${UNIVERSE_CONFIG.partner.girlfriendName}`,
        },
        musicSettings: {
          enabled: true,
          selectedAssetPath: "",
          coverAssetPath: "",
          pageTurnAssetPath: "",
          title: MUSIC_DATA.title,
          artist: MUSIC_DATA.artist,
          volume: MUSIC_DATA.defaultVolume,
          loop: true,
        },
        guestCodeHash: initialGuestCode ? hashSecret(initialGuestCode) : "",
        isDraft: false,
        publishedAt: new Date(),
        updatedAt: new Date(),
      });
    }

    // 3. Memories
    if ((await MemoryModel.countDocuments()) === 0) {
      await MemoryModel.insertMany(
        MEMORIES_DATA.map((m, idx) => ({
          id: m.id,
          assetPath: m.src,
          title: m.title,
          date: m.date,
          caption: m.caption,
          description: m.description,
          quote: m.quote ?? "",
          hiddenMessage: m.hiddenMessage ?? "",
          aspectRatio: m.aspectRatio,
          order: m.order,
          isFeatured: idx < 3,
          scrapbookPage: idx + 1,
          enabled: true,
        }))
      );
    }

    // 4. LoveLetters
    if ((await LoveLetterModel.countDocuments()) === 0) {
      await LoveLetterModel.create({
        id: LOVE_LETTER_DATA.id,
        chapterTitle: LOVE_LETTER_DATA.chapterTitle,
        envelopePrompt: LOVE_LETTER_DATA.envelopePrompt,
        body: LOVE_LETTER_DATA.body,
        signature: LOVE_LETTER_DATA.signature,
        isDraft: false,
        publishedAt: new Date(),
      });
    }

    // 5. QuizQuestions
    if ((await QuizQuestionModel.countDocuments()) === 0) {
      await QuizQuestionModel.insertMany(
        QUIZ_QUESTIONS_DATA.map((q) => ({
          id: q.id,
          order: q.order,
          type: q.type,
          prompt: q.prompt,
          hint: q.hint ?? "",
          options: q.options ?? [],
          photoAssetPath: q.photoSrc ?? "",
          blankParts: q.blankParts ?? [],
          blankCount: q.blankCount ?? 3,
          pair: q.pair ?? [],
          isFactual: Boolean(q.isFactual),
          correctAnswer: q.correctAnswer ?? null,
          reactionNote: q.reactionNote ?? "",
          enabled: true,
        }))
      );
    }

    // 6. Wishes (27)
    if ((await WishModel.countDocuments()) === 0) {
      await WishModel.insertMany(
        WISHES_27_DATA.map((w) => ({
          id: w.id,
          number: w.number,
          text: w.text,
          x: w.x,
          z: w.z,
          enabled: true,
          submittedByGuest: false,
          createdAt: new Date(),
        }))
      );
    }

    // 7. ScratchCards
    if ((await ScratchCardModel.countDocuments()) === 0) {
      await ScratchCardModel.insertMany(
        SCRATCH_REWARDS_DATA.map((s) => ({
          id: s.id,
          order: s.order,
          title: s.title,
          subtitle: s.subtitle,
          emoji: s.emoji,
          enabled: true,
        }))
      );
    }

    // 8. OpenWhenLetters
    if ((await OpenWhenModel.countDocuments()) === 0) {
      await OpenWhenModel.insertMany(
        OPEN_WHEN_LETTERS_DATA.map((o, idx) => ({
          id: o.id,
          order: idx + 1,
          title: o.title,
          promptTag: o.promptTag,
          body: o.body,
          signature: o.signature,
          accentColor: o.accentColor,
          animationStyle: o.animationStyle,
          enabled: true,
        }))
      );
    }

    // 9. GiftMessages
    if ((await GiftMessageModel.countDocuments()) === 0) {
      await GiftMessageModel.create({
        id: "primary-gift",
        quote: GIFT_BOX_DATA.quote,
        giftImageAssetPath: "",
        roses: GIFT_BOX_DATA.roses,
      });
    }

    // 10. BucketList
    if ((await BucketListModel.countDocuments()) === 0) {
      await BucketListModel.insertMany(
        BUCKET_LIST_DATA.map((b) => ({
          id: b.id,
          title: b.title,
          category: b.category,
          isCustom: false,
          selectedByGuest: false,
          enabled: true,
          createdAt: new Date(),
        }))
      );
    }

    globalForSeed.__universeSeeded = true;
  };

  globalForSeed.__universeSeedPromise = run().finally(() => {
    globalForSeed.__universeSeedPromise = null;
  });

  return globalForSeed.__universeSeedPromise;
}

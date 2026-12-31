import { NextResponse } from "next/server";
import { getAssetManifest } from "@/lib/assets/manifest";
import { requireAdmin } from "@/lib/auth/session";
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
import {
  clampNumber,
  sanitizeId,
  sanitizeString,
  sanitizeStringArray,
} from "@/lib/validation/schemas";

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
      settings,
      memories,
      loveLetter,
      quizQuestions,
      wishes,
      scratchCards,
      openWhenLetters,
      giftMessage,
      bucketList,
    ] = await Promise.all([
      WebsiteSettingsModel.findOne({ key: "primary" })
        .select("-guestCodeHash")
        .lean(),
      MemoryModel.find().sort({ order: 1 }).lean(),
      LoveLetterModel.findOne().lean(),
      QuizQuestionModel.find().sort({ order: 1 }).lean(),
      WishModel.find().sort({ number: 1 }).lean(),
      ScratchCardModel.find().sort({ order: 1 }).lean(),
      OpenWhenModel.find().sort({ order: 1 }).lean(),
      GiftMessageModel.findOne().lean(),
      BucketListModel.find().sort({ createdAt: 1 }).lean(),
    ]);

    return NextResponse.json({
      settings,
      memories,
      loveLetter,
      quizQuestions,
      wishes,
      scratchCards,
      openWhenLetters,
      giftMessage,
      bucketList,
      manifest: getAssetManifest(),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load CMS content." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "MONGODB_URI is not configured." },
      { status: 503 }
    );
  }

  let body: { section?: unknown; data?: unknown } = {};
  try {
    body = (await request.json()) as { section?: unknown; data?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const section = sanitizeString(body.section, 60);
  const data = body.data;

  try {
    await connectDB();

    if (section === "settings" && data && typeof data === "object") {
      const s = data as Record<string, unknown>;
      const headings = (s.chapterHeadings ?? {}) as Record<string, unknown>;
      const gameMsgs = (s.gameMessages ?? {}) as Record<string, unknown>;
      const publish = Boolean(s.publish);

      await WebsiteSettingsModel.updateOne(
        { key: "primary" },
        {
          $set: {
            girlfriendName: sanitizeString(s.girlfriendName, 80) || "My Love",
            authorName: sanitizeString(s.authorName, 80) || "Akash",
            siteTitle: sanitizeString(s.siteTitle, 120) || "Our Universe 2027",
            welcomeGreeting: sanitizeString(s.welcomeGreeting, 160),
            welcomeSubtitle: sanitizeString(s.welcomeSubtitle, 300),
            newYearQuote: sanitizeString(s.newYearQuote, 300),
            newYearCelebrationHeading: sanitizeString(
              s.newYearCelebrationHeading,
              180
            ),
            newYearCelebrationLines: sanitizeStringArray(
              s.newYearCelebrationLines,
              10,
              250
            ),
            heroTitle: sanitizeString(s.heroTitle, 120),
            heroSubtitle: sanitizeString(s.heroSubtitle, 300),
            relationshipStartDate: sanitizeString(s.relationshipStartDate, 40),
            finalCelebrationMessage: sanitizeString(
              s.finalCelebrationMessage,
              300
            ),
            finaleFinalMessage: sanitizeString(s.finaleFinalMessage, 15000),
            midnightSurpriseMessage: sanitizeString(
              s.midnightSurpriseMessage,
              4000
            ),
            midnightSurprisePhotoPath: sanitizeString(
              s.midnightSurprisePhotoPath,
              400
            ),
            certificateQuote: sanitizeString(s.certificateQuote, 400),
            certificatePhotoPath: sanitizeString(s.certificatePhotoPath, 400),
            adminPreviewMidnight: Boolean(s.adminPreviewMidnight),
            chapterHeadings: {
              storyTransitionHeading: sanitizeString(
                headings.storyTransitionHeading,
                200
              ),
              storyTransitionSubtitle: sanitizeString(
                headings.storyTransitionSubtitle,
                200
              ),
              galleryTitle: sanitizeString(headings.galleryTitle, 120),
              bookChapterTitle: sanitizeString(headings.bookChapterTitle, 120),
              bookCoverTitle: sanitizeString(headings.bookCoverTitle, 120),
              bookCoverYears: sanitizeString(headings.bookCoverYears, 40),
              loveLetterTitle: sanitizeString(headings.loveLetterTitle, 120),
              phase2EndingTitle: sanitizeString(
                headings.phase2EndingTitle,
                200
              ),
              phase2EndingSubtitle: sanitizeString(
                headings.phase2EndingSubtitle,
                200
              ),
              phase2EndingCta: sanitizeString(headings.phase2EndingCta, 120),
            },
            romanticQuotes: sanitizeStringArray(s.romanticQuotes, 25, 300),
            gameMessages: {
              catchHeartWin: sanitizeString(gameMsgs.catchHeartWin, 300),
              memoryMatchWin: sanitizeString(gameMsgs.memoryMatchWin, 300),
              connectHeartsReveal: sanitizeString(
                gameMsgs.connectHeartsReveal,
                160
              ),
            },
            isDraft: !publish,
            publishedAt: publish ? new Date() : null,
            updatedAt: new Date(),
          },
        }
      );
      return NextResponse.json({ ok: true });
    }

    if (section === "music" && data && typeof data === "object") {
      const m = data as Record<string, unknown>;
      await WebsiteSettingsModel.updateOne(
        { key: "primary" },
        {
          $set: {
            musicSettings: {
              enabled: Boolean(m.enabled),
              selectedAssetPath: sanitizeString(m.selectedAssetPath, 300),
              coverAssetPath: sanitizeString(m.coverAssetPath, 300),
              pageTurnAssetPath: sanitizeString(m.pageTurnAssetPath, 300),
              title: sanitizeString(m.title, 160) || "Our Song",
              artist: sanitizeString(m.artist, 120) || "For My Love",
              volume: clampNumber(m.volume, 0, 1, 0.6),
              loop: Boolean(m.loop),
            },
            updatedAt: new Date(),
          },
        }
      );
      return NextResponse.json({ ok: true });
    }

    if (section === "memories" && Array.isArray(data)) {
      const items = data.slice(0, 150).map((raw, idx) => {
        const m = raw as Record<string, unknown>;
        return {
          id: sanitizeId(m.id) || `memory-${idx + 1}`,
          assetPath: sanitizeString(m.assetPath, 400) || "/memories/memory-1.svg",
          title: sanitizeString(m.title, 160) || `Memory ${idx + 1}`,
          date: sanitizeString(m.date, 80),
          caption: sanitizeString(m.caption, 400),
          description: sanitizeString(m.description, 2000),
          quote: sanitizeString(m.quote, 400),
          hiddenMessage: sanitizeString(m.hiddenMessage, 400),
          aspectRatio: clampNumber(m.aspectRatio, 0.4, 2.5, 1),
          order: clampNumber(m.order, 0, 999, idx + 1),
          isFeatured: Boolean(m.isFeatured),
          scrapbookPage: clampNumber(m.scrapbookPage, 1, 999, idx + 1),
          enabled: m.enabled !== false,
        };
      });
      await MemoryModel.deleteMany({});
      if (items.length > 0) await MemoryModel.insertMany(items);
      return NextResponse.json({ ok: true });
    }

    if (section === "loveLetter" && data && typeof data === "object") {
      const l = data as Record<string, unknown>;
      const publish = l.isDraft !== true;
      await LoveLetterModel.updateOne(
        { id: sanitizeId(l.id) || "letter-2027" },
        {
          $set: {
            chapterTitle: sanitizeString(l.chapterTitle, 160),
            envelopePrompt: sanitizeString(l.envelopePrompt, 240),
            body: sanitizeString(l.body, 25000),
            signature: sanitizeString(l.signature, 100),
            isDraft: !publish,
            publishedAt: publish ? new Date() : null,
          },
        },
        { upsert: true }
      );
      return NextResponse.json({ ok: true });
    }

    if (section === "quizQuestions" && Array.isArray(data)) {
      const items = data.slice(0, 200).map((raw, idx) => {
        const q = raw as Record<string, unknown>;
        const opts = Array.isArray(q.options)
          ? q.options.slice(0, 20).map((o, oIdx) => {
              const opt = o as Record<string, unknown>;
              return {
                id: sanitizeId(opt.id) || `opt-${oIdx + 1}`,
                label: sanitizeString(opt.label, 250),
                emoji: sanitizeString(opt.emoji, 12),
              };
            })
          : [];
        const pair = Array.isArray(q.pair)
          ? q.pair.slice(0, 2).map((o, oIdx) => {
              const opt = o as Record<string, unknown>;
              return {
                id: sanitizeId(opt.id) || `pair-${oIdx + 1}`,
                label: sanitizeString(opt.label, 250),
                emoji: sanitizeString(opt.emoji, 12),
              };
            })
          : [];
        return {
          id: sanitizeId(q.id) || `admin-q-${Date.now()}-${idx + 1}`,
          order: idx + 1,
          type: sanitizeString(q.type, 40) || "short_text",
          prompt: sanitizeString(q.prompt, 500),
          hint: sanitizeString(q.hint, 300),
          placeholder: sanitizeString(q.placeholder, 200),
          options: opts,
          photoAssetPath: sanitizeString(q.photoAssetPath, 400),
          blankParts: sanitizeStringArray(q.blankParts, 20, 200),
          blankCount: clampNumber(q.blankCount, 1, 6, 3),
          pair,
          isFactual: Boolean(q.isFactual),
          correctAnswer: q.correctAnswer ?? null,
          reactionNote: sanitizeString(q.reactionNote, 300),
          enabled: q.enabled !== false,
        };
      });
      await QuizQuestionModel.deleteMany({});
      if (items.length > 0) await QuizQuestionModel.insertMany(items);
      return NextResponse.json({ ok: true });
    }

    if (section === "wishes" && Array.isArray(data)) {
      const items = data.slice(0, 300).map((raw, idx) => {
        const w = raw as Record<string, unknown>;
        const num = idx + 1;
        const angle = num * 2.3999632;
        const radius = 1.15 + Math.sqrt(num / Math.max(27, data.length)) * 3.1;
        return {
          id: sanitizeId(w.id) || `wish-${num}`,
          number: num,
          text: sanitizeString(w.text, 500),
          x:
            typeof w.x === "number"
              ? w.x
              : Number((Math.cos(angle) * radius).toFixed(3)),
          z:
            typeof w.z === "number"
              ? w.z
              : Number((Math.sin(angle) * radius * 0.72 - 0.5).toFixed(3)),
          enabled: w.enabled !== false,
          submittedByGuest: Boolean(w.submittedByGuest),
          createdAt: new Date(),
        };
      });
      await WishModel.deleteMany({});
      if (items.length > 0) await WishModel.insertMany(items);
      return NextResponse.json({ ok: true });
    }

    if (section === "scratchCards" && Array.isArray(data)) {
      const items = data.slice(0, 100).map((raw, idx) => {
        const s = raw as Record<string, unknown>;
        return {
          id: sanitizeId(s.id) || `reward-${idx + 1}`,
          order: idx + 1,
          title: sanitizeString(s.title, 200),
          subtitle: sanitizeString(s.subtitle, 300),
          emoji: sanitizeString(s.emoji, 12) || "🎁",
          enabled: s.enabled !== false,
        };
      });
      await ScratchCardModel.deleteMany({});
      if (items.length > 0) await ScratchCardModel.insertMany(items);
      return NextResponse.json({ ok: true });
    }

    if (section === "openWhenLetters" && Array.isArray(data)) {
      const items = data.slice(0, 100).map((raw, idx) => {
        const o = raw as Record<string, unknown>;
        return {
          id: sanitizeId(o.id) || `ow-${idx + 1}`,
          order: idx + 1,
          title: sanitizeString(o.title, 200),
          promptTag: sanitizeString(o.promptTag, 160),
          body: sanitizeString(o.body, 15000),
          signature: sanitizeString(o.signature, 100),
          accentColor: sanitizeString(o.accentColor, 20) || "#FF699E",
          animationStyle: sanitizeString(o.animationStyle, 30) || "wax-break",
          enabled: o.enabled !== false,
        };
      });
      await OpenWhenModel.deleteMany({});
      if (items.length > 0) await OpenWhenModel.insertMany(items);
      return NextResponse.json({ ok: true });
    }

    if (section === "giftMessage" && data && typeof data === "object") {
      const g = data as Record<string, unknown>;
      const roses = Array.isArray(g.roses)
        ? g.roses.slice(0, 30).map((r, rIdx) => {
            const rose = r as Record<string, unknown>;
            return {
              id: sanitizeId(rose.id) || `rose-${rIdx + 1}`,
              label: sanitizeString(rose.label, 80),
              reason: sanitizeString(rose.reason, 400),
            };
          })
        : [];
      await GiftMessageModel.updateOne(
        { id: "primary-gift" },
        {
          $set: {
            quote: sanitizeString(g.quote, 500),
            giftImageAssetPath: sanitizeString(g.giftImageAssetPath, 400),
            roses,
          },
        },
        { upsert: true }
      );
      return NextResponse.json({ ok: true });
    }

    if (section === "bucketList" && Array.isArray(data)) {
      const items = data.slice(0, 200).map((raw, idx) => {
        const b = raw as Record<string, unknown>;
        return {
          id: sanitizeId(b.id) || `bl-${idx + 1}`,
          title: sanitizeString(b.title, 300),
          category: sanitizeString(b.category, 80) || "Dreams",
          isCustom: Boolean(b.isCustom),
          selectedByGuest: Boolean(b.selectedByGuest),
          enabled: b.enabled !== false,
          createdAt: new Date(),
        };
      });
      await BucketListModel.deleteMany({});
      if (items.length > 0) await BucketListModel.insertMany(items);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown section." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save changes to MongoDB." },
      { status: 500 }
    );
  }
}

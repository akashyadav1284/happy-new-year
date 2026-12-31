import mongoose, { Schema, type Model } from "mongoose";

/* 1. Admin */
export interface AdminDoc {
  username: string;
  passwordHash: string;
  updatedAt: Date;
}

const AdminSchema = new Schema<AdminDoc>(
  {
    username: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "Admin" }
);

/* 2. WebsiteSettings */
export interface WebsiteSettingsDoc {
  key: string;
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
  midnightSurprisePhotoPath: string;
  certificateQuote: string;
  certificatePhotoPath: string;
  adminPreviewMidnight: boolean;
  chapterHeadings: {
    storyTransitionHeading: string;
    storyTransitionSubtitle: string;
    galleryTitle: string;
    bookChapterTitle: string;
    bookCoverTitle: string;
    bookCoverYears: string;
    loveLetterTitle: string;
    phase2EndingTitle: string;
    phase2EndingSubtitle: string;
    phase2EndingCta: string;
  };
  romanticQuotes: string[];
  gameMessages: {
    catchHeartWin: string;
    memoryMatchWin: string;
    connectHeartsReveal: string;
  };
  musicSettings: {
    enabled: boolean;
    selectedAssetPath: string;
    coverAssetPath: string;
    pageTurnAssetPath: string;
    title: string;
    artist: string;
    volume: number;
    loop: boolean;
  };
  guestCodeHash: string;
  isDraft: boolean;
  publishedAt: Date | null;
  updatedAt: Date;
}

const WebsiteSettingsSchema = new Schema<WebsiteSettingsDoc>(
  {
    key: { type: String, required: true, unique: true, default: "primary" },
    girlfriendName: { type: String, required: true },
    authorName: { type: String, required: true },
    siteTitle: { type: String, required: true },
    welcomeGreeting: { type: String, required: true },
    welcomeSubtitle: { type: String, required: true },
    newYearQuote: { type: String, required: true },
    newYearCelebrationHeading: { type: String, required: true },
    newYearCelebrationLines: { type: [String], default: [] },
    heroTitle: { type: String, required: true },
    heroSubtitle: { type: String, required: true },
    relationshipStartDate: { type: String, default: "2026-01-01" },
    finalCelebrationMessage: { type: String, required: true },
    finaleFinalMessage: { type: String, default: "" },
    midnightSurpriseMessage: { type: String, default: "" },
    midnightSurprisePhotoPath: { type: String, default: "" },
    certificateQuote: { type: String, default: "" },
    certificatePhotoPath: { type: String, default: "" },
    adminPreviewMidnight: { type: Boolean, default: false },
    chapterHeadings: {
      storyTransitionHeading: { type: String, required: true },
      storyTransitionSubtitle: { type: String, required: true },
      galleryTitle: { type: String, required: true },
      bookChapterTitle: { type: String, required: true },
      bookCoverTitle: { type: String, required: true },
      bookCoverYears: { type: String, required: true },
      loveLetterTitle: { type: String, required: true },
      phase2EndingTitle: { type: String, required: true },
      phase2EndingSubtitle: { type: String, required: true },
      phase2EndingCta: { type: String, required: true },
    },
    romanticQuotes: { type: [String], default: [] },
    gameMessages: {
      catchHeartWin: { type: String, default: "" },
      memoryMatchWin: { type: String, default: "" },
      connectHeartsReveal: { type: String, default: "" },
    },
    musicSettings: {
      enabled: { type: Boolean, default: true },
      selectedAssetPath: { type: String, default: "" },
      coverAssetPath: { type: String, default: "" },
      pageTurnAssetPath: { type: String, default: "" },
      title: { type: String, required: true },
      artist: { type: String, required: true },
      volume: { type: Number, default: 0.6 },
      loop: { type: Boolean, default: true },
    },
    guestCodeHash: { type: String, default: "" },
    isDraft: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "WebsiteSettings" }
);

/* 3. Memories */
export interface MemoryDoc {
  id: string;
  assetPath: string;
  title: string;
  date: string;
  caption: string;
  description: string;
  quote: string;
  hiddenMessage: string;
  aspectRatio: number;
  order: number;
  isFeatured: boolean;
  scrapbookPage: number;
  enabled: boolean;
}

const MemorySchema = new Schema<MemoryDoc>(
  {
    id: { type: String, required: true, unique: true },
    assetPath: { type: String, required: true },
    title: { type: String, required: true },
    date: { type: String, default: "" },
    caption: { type: String, default: "" },
    description: { type: String, default: "" },
    quote: { type: String, default: "" },
    hiddenMessage: { type: String, default: "" },
    aspectRatio: { type: Number, default: 1 },
    order: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    scrapbookPage: { type: Number, default: 1 },
    enabled: { type: Boolean, default: true },
  },
  { collection: "Memories" }
);

/* 4. LoveLetters */
export interface LoveLetterDoc {
  id: string;
  chapterTitle: string;
  envelopePrompt: string;
  body: string;
  signature: string;
  isDraft: boolean;
  publishedAt: Date | null;
}

const LoveLetterSchema = new Schema<LoveLetterDoc>(
  {
    id: { type: String, required: true, unique: true },
    chapterTitle: { type: String, required: true },
    envelopePrompt: { type: String, required: true },
    body: { type: String, required: true },
    signature: { type: String, required: true },
    isDraft: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
  },
  { collection: "LoveLetters" }
);

/* 5. QuizQuestions */
export interface QuizQuestionDoc {
  id: string;
  order: number;
  type: string;
  prompt: string;
  hint: string;
  placeholder?: string;
  options: Array<{ id: string; label: string; emoji?: string }>;
  photoAssetPath: string;
  blankParts: string[];
  blankCount: number;
  pair: Array<{ id: string; label: string; emoji?: string }>;
  isFactual: boolean;
  correctAnswer: Schema.Types.Mixed;
  reactionNote: string;
  enabled: boolean;
}

const QuizQuestionSchema = new Schema<QuizQuestionDoc>(
  {
    id: { type: String, required: true, unique: true },
    order: { type: Number, default: 1 },
    type: { type: String, required: true },
    prompt: { type: String, required: true },
    hint: { type: String, default: "" },
    placeholder: { type: String, default: "" },
    options: { type: [{ id: String, label: String, emoji: String }], default: [] },
    photoAssetPath: { type: String, default: "" },
    blankParts: { type: [String], default: [] },
    blankCount: { type: Number, default: 3 },
    pair: { type: [{ id: String, label: String, emoji: String }], default: [] },
    isFactual: { type: Boolean, default: false },
    correctAnswer: { type: Schema.Types.Mixed, default: null },
    reactionNote: { type: String, default: "" },
    enabled: { type: Boolean, default: true },
  },
  { collection: "QuizQuestions" }
);

/* 6. QuizResponses (preserves historical questionText snapshot) */
export interface QuizResponseDoc {
  submissionId: string;
  sessionId: string;
  answers: Array<{
    questionId: string;
    questionText: string;
    selectedOptions: string[];
    writtenAnswer: string;
    skipped: boolean;
    isCorrectFactual?: boolean;
  }>;
  isRead: boolean;
  isFavourite: boolean;
  submittedAt: Date;
}

const QuizResponseSchema = new Schema<QuizResponseDoc>(
  {
    submissionId: { type: String, required: true, unique: true },
    sessionId: { type: String, required: true },
    answers: {
      type: [
        {
          questionId: String,
          questionText: String,
          selectedOptions: [String],
          writtenAnswer: String,
          skipped: Boolean,
          isCorrectFactual: Boolean,
        },
      ],
      default: [],
    },
    isRead: { type: Boolean, default: false },
    isFavourite: { type: Boolean, default: false },
    submittedAt: { type: Date, default: Date.now },
  },
  { collection: "QuizResponses" }
);

/* 7. PersonalReplies */
export interface PersonalReplyDoc {
  submissionId: string;
  sessionId: string;
  personalMessage: string;
  newYearWishForMe: string;
  biggestWishForUs2027: string;
  neverToldMe: string;
  improveTogether: string;
  promiseFor2027: string;
  favouriteMoment2026: string;
  messageForFutureSelves: string;
  isRead: boolean;
  isFavourite: boolean;
  submittedAt: Date;
}

const PersonalReplySchema = new Schema<PersonalReplyDoc>(
  {
    submissionId: { type: String, required: true, unique: true },
    sessionId: { type: String, required: true },
    personalMessage: { type: String, default: "" },
    newYearWishForMe: { type: String, default: "" },
    biggestWishForUs2027: { type: String, default: "" },
    neverToldMe: { type: String, default: "" },
    improveTogether: { type: String, default: "" },
    promiseFor2027: { type: String, default: "" },
    favouriteMoment2026: { type: String, default: "" },
    messageForFutureSelves: { type: String, default: "" },
    isRead: { type: Boolean, default: false },
    isFavourite: { type: Boolean, default: false },
    submittedAt: { type: Date, default: Date.now },
  },
  { collection: "PersonalReplies" }
);

/* 8. Wishes */
export interface WishDoc {
  id: string;
  number: number;
  text: string;
  x: number;
  z: number;
  enabled: boolean;
  submittedByGuest: boolean;
  createdAt: Date;
}

const WishSchema = new Schema<WishDoc>(
  {
    id: { type: String, required: true, unique: true },
    number: { type: Number, required: true },
    text: { type: String, required: true },
    x: { type: Number, default: 0 },
    z: { type: Number, default: 0 },
    enabled: { type: Boolean, default: true },
    submittedByGuest: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "Wishes" }
);

/* 9. ScratchCards */
export interface ScratchCardDoc {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  emoji: string;
  enabled: boolean;
}

const ScratchCardSchema = new Schema<ScratchCardDoc>(
  {
    id: { type: String, required: true, unique: true },
    order: { type: Number, default: 1 },
    title: { type: String, required: true },
    subtitle: { type: String, default: "" },
    emoji: { type: String, default: "🎁" },
    enabled: { type: Boolean, default: true },
  },
  { collection: "ScratchCards" }
);

/* 10. OpenWhenLetters */
export interface OpenWhenDoc {
  id: string;
  order: number;
  title: string;
  promptTag: string;
  body: string;
  signature: string;
  accentColor: string;
  animationStyle: string;
  enabled: boolean;
}

const OpenWhenSchema = new Schema<OpenWhenDoc>(
  {
    id: { type: String, required: true, unique: true },
    order: { type: Number, default: 1 },
    title: { type: String, required: true },
    promptTag: { type: String, default: "" },
    body: { type: String, required: true },
    signature: { type: String, default: "Akash" },
    accentColor: { type: String, default: "#FF699E" },
    animationStyle: { type: String, default: "wax-break" },
    enabled: { type: Boolean, default: true },
  },
  { collection: "OpenWhenLetters" }
);

/* 11. GiftMessages */
export interface GiftMessageDoc {
  id: string;
  quote: string;
  giftImageAssetPath: string;
  roses: Array<{ id: string; label: string; reason: string }>;
}

const GiftMessageSchema = new Schema<GiftMessageDoc>(
  {
    id: { type: String, required: true, unique: true },
    quote: { type: String, required: true },
    giftImageAssetPath: { type: String, default: "" },
    roses: { type: [{ id: String, label: String, reason: String }], default: [] },
  },
  { collection: "GiftMessages" }
);

/* 12. BucketList */
export interface BucketListDoc {
  id: string;
  title: string;
  category: string;
  isCustom: boolean;
  selectedByGuest: boolean;
  enabled: boolean;
  createdAt: Date;
}

const BucketListSchema = new Schema<BucketListDoc>(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    category: { type: String, default: "Dreams" },
    isCustom: { type: Boolean, default: false },
    selectedByGuest: { type: Boolean, default: false },
    enabled: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "BucketList" }
);

/* 13. GameResponses */
export interface GameResponseDoc {
  submissionId: string;
  sessionId: string;
  catchHeartHighScore: number;
  memoryMatchBestMoves: number | null;
  connectHeartsCompleted: boolean;
  thisOrThatChoices: Array<{
    promptId: string;
    promptLabel: string;
    chosenOption: string;
    chosenAt: string;
  }>;
  isRead: boolean;
  submittedAt: Date;
}

const GameResponseSchema = new Schema<GameResponseDoc>(
  {
    submissionId: { type: String, required: true, unique: true },
    sessionId: { type: String, required: true },
    catchHeartHighScore: { type: Number, default: 0 },
    memoryMatchBestMoves: { type: Number, default: null },
    connectHeartsCompleted: { type: Boolean, default: false },
    thisOrThatChoices: {
      type: [
        {
          promptId: String,
          promptLabel: String,
          chosenOption: String,
          chosenAt: String,
        },
      ],
      default: [],
    },
    isRead: { type: Boolean, default: false },
    submittedAt: { type: Date, default: Date.now },
  },
  { collection: "GameResponses" }
);

/* 14. Notifications */
export interface NotificationDoc {
  id: string;
  type: "quiz" | "letter" | "wish" | "bucket" | "game";
  title: string;
  summary: string;
  referenceId: string;
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<NotificationDoc>(
  {
    id: { type: String, required: true, unique: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    summary: { type: String, default: "" },
    referenceId: { type: String, default: "" },
    isRead: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "Notifications" }
);

export const AdminModel: Model<AdminDoc> =
  mongoose.models.Admin || mongoose.model<AdminDoc>("Admin", AdminSchema);

export const WebsiteSettingsModel: Model<WebsiteSettingsDoc> =
  mongoose.models.WebsiteSettings ||
  mongoose.model<WebsiteSettingsDoc>("WebsiteSettings", WebsiteSettingsSchema);

export const MemoryModel: Model<MemoryDoc> =
  mongoose.models.Memories ||
  mongoose.model<MemoryDoc>("Memories", MemorySchema);

export const LoveLetterModel: Model<LoveLetterDoc> =
  mongoose.models.LoveLetters ||
  mongoose.model<LoveLetterDoc>("LoveLetters", LoveLetterSchema);

export const QuizQuestionModel: Model<QuizQuestionDoc> =
  mongoose.models.QuizQuestions ||
  mongoose.model<QuizQuestionDoc>("QuizQuestions", QuizQuestionSchema);

export const QuizResponseModel: Model<QuizResponseDoc> =
  mongoose.models.QuizResponses ||
  mongoose.model<QuizResponseDoc>("QuizResponses", QuizResponseSchema);

export const PersonalReplyModel: Model<PersonalReplyDoc> =
  mongoose.models.PersonalReplies ||
  mongoose.model<PersonalReplyDoc>("PersonalReplies", PersonalReplySchema);

export const WishModel: Model<WishDoc> =
  mongoose.models.Wishes || mongoose.model<WishDoc>("Wishes", WishSchema);

export const ScratchCardModel: Model<ScratchCardDoc> =
  mongoose.models.ScratchCards ||
  mongoose.model<ScratchCardDoc>("ScratchCards", ScratchCardSchema);

export const OpenWhenModel: Model<OpenWhenDoc> =
  mongoose.models.OpenWhenLetters ||
  mongoose.model<OpenWhenDoc>("OpenWhenLetters", OpenWhenSchema);

export const GiftMessageModel: Model<GiftMessageDoc> =
  mongoose.models.GiftMessages ||
  mongoose.model<GiftMessageDoc>("GiftMessages", GiftMessageSchema);

export const BucketListModel: Model<BucketListDoc> =
  mongoose.models.BucketList ||
  mongoose.model<BucketListDoc>("BucketList", BucketListSchema);

export const GameResponseModel: Model<GameResponseDoc> =
  mongoose.models.GameResponses ||
  mongoose.model<GameResponseDoc>("GameResponses", GameResponseSchema);

export const NotificationModel: Model<NotificationDoc> =
  mongoose.models.Notifications ||
  mongoose.model<NotificationDoc>("Notifications", NotificationSchema);

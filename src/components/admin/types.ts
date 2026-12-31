import type { AssetManifest, DiscoveredAsset } from "@/lib/assets/manifest";
import type { SiteCustomisation } from "@/lib/content/universeServerLoader";

export type AdminSectionId =
  | "overview"
  | "settings"
  | "photos"
  | "book"
  | "letter"
  | "music"
  | "quiz-builder"
  | "quiz-responses"
  | "her-letters"
  | "wishes"
  | "scratch-cards"
  | "open-when"
  | "gifts"
  | "bucket-list"
  | "games"
  | "notifications"
  | "security"
  | "preview";

export interface AdminOverviewStats {
  memoriesCount: number;
  quizCount: number;
  quizResponsesCount: number;
  unreadQuizCount: number;
  repliesCount: number;
  unreadRepliesCount: number;
  wishesCount: number;
  selectedBucketCount: number;
  gameResponsesCount: number;
  unreadNotificationsCount: number;
  localAssetsCount: number;
}

export interface AdminNotificationItem {
  id: string;
  type: "quiz" | "letter" | "wish" | "bucket" | "game";
  title: string;
  summary: string;
  referenceId: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminMemoryItem {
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

export interface AdminLoveLetter {
  id: string;
  chapterTitle: string;
  envelopePrompt: string;
  body: string;
  signature: string;
  isDraft: boolean;
}

export interface AdminQuizOption {
  id: string;
  label: string;
  emoji?: string;
}

export interface AdminQuizQuestion {
  id: string;
  order: number;
  type: string;
  prompt: string;
  hint: string;
  options: AdminQuizOption[];
  photoAssetPath: string;
  blankParts: string[];
  blankCount: number;
  pair: AdminQuizOption[];
  isFactual: boolean;
  correctAnswer: string | string[] | null;
  reactionNote: string;
  enabled: boolean;
}

export interface AdminWishItem {
  id: string;
  number: number;
  text: string;
  x?: number;
  z?: number;
  enabled: boolean;
  submittedByGuest: boolean;
}

export interface AdminScratchCard {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  emoji: string;
  enabled: boolean;
}

export interface AdminOpenWhenLetter {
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

export interface AdminGiftMessage {
  id: string;
  quote: string;
  giftImageAssetPath: string;
  roses: Array<{ id: string; label: string; reason: string }>;
}

export interface AdminBucketListItem {
  id: string;
  title: string;
  category: string;
  isCustom: boolean;
  selectedByGuest: boolean;
  enabled: boolean;
}

export interface AdminWebsiteSettings extends SiteCustomisation {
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
  isDraft?: boolean;
}

export interface AdminContentPayload {
  settings: AdminWebsiteSettings;
  memories: AdminMemoryItem[];
  loveLetter: AdminLoveLetter;
  quizQuestions: AdminQuizQuestion[];
  wishes: AdminWishItem[];
  scratchCards: AdminScratchCard[];
  openWhenLetters: AdminOpenWhenLetter[];
  giftMessage: AdminGiftMessage;
  bucketList: AdminBucketListItem[];
  manifest: AssetManifest;
}

export interface AdminQuizResponse {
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
  submittedAt: string;
}

export interface AdminPersonalReply {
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
  submittedAt: string;
}

export interface AdminGameResponse {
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
  submittedAt: string;
}

export interface AdminResponsesPayload {
  quizResponses: AdminQuizResponse[];
  personalReplies: AdminPersonalReply[];
  gameResponses: AdminGameResponse[];
  bucketList: AdminBucketListItem[];
  guestWishes: AdminWishItem[];
  notifications: AdminNotificationItem[];
}

export function resolveAdminAssetPreview(relativePath: string): string {
  if (!relativePath) return "";
  if (relativePath.startsWith("assets/")) {
    return `/api/media/${relativePath.slice("assets/".length)}`;
  }
  return relativePath;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type { AssetManifest, DiscoveredAsset };

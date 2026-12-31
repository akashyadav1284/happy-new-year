/**
 * Phase 3 Modular TypeScript Interfaces & Backend-Ready Contracts
 *
 * All content types and submission structures are cleanly decoupled
 * for Phase 4 Supabase database + admin dashboard integration.
 */

export type QuizQuestionType =
  | "multiple_choice"
  | "single_choice"
  | "multiple_selection"
  | "short_text"
  | "long_paragraph"
  | "yes_no"
  | "emoji_selection"
  | "rating"
  | "photo_based"
  | "this_or_that"
  | "fill_in_blanks";

export interface QuizOption {
  id: string;
  label: string;
  emoji?: string;
}

export interface QuizQuestion {
  id: string;
  order: number;
  type: QuizQuestionType;
  prompt: string;
  hint?: string;
  placeholder?: string;
  options?: QuizOption[];
  /** For `photo_based` questions */
  photoSrc?: string;
  photoAlt?: string;
  /** For `fill_in_blanks`: e.g. ["Our relationship feels ", "___", ", ", "___", ", and ", "___", "."] */
  blankParts?: string[];
  blankCount?: number;
  /** For `this_or_that` */
  pair?: [QuizOption, QuizOption];
  /** Optional factual check — personal/emotional answers are never scored */
  isFactual?: boolean;
  correctAnswer?: string | string[];
  reactionNote?: string;
}

export type QuizAnswerValue = string | string[] | number | null;

export interface QuizAnswerRecord {
  questionId: string;
  questionText: string;
  answer: QuizAnswerValue;
  skipped: boolean;
  submittedAt: string;
  sessionId: string;
  isCorrectFactual?: boolean;
}

export interface ThisOrThatPrompt {
  id: string;
  leftLabel: string;
  rightLabel: string;
  leftEmoji: string;
  rightEmoji: string;
}

export interface ThisOrThatChoice {
  promptId: string;
  promptLabel: string;
  chosenOption: string;
  chosenAt: string;
}

export interface GamePreferences {
  catchHeartHighScore: number;
  memoryMatchBestMoves: number | null;
  connectHeartsCompleted: boolean;
  thisOrThatChoices: ThisOrThatChoice[];
}

export interface NewYearWish27 {
  id: string;
  number: number;
  text: string;
  /** Normalized garden position */
  x: number;
  z: number;
}

export interface ScratchReward {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  order: number;
}

export interface RoseReason {
  id: string;
  label: string;
  reason: string;
}

export interface GiftBoxContent {
  quote: string;
  roses: RoseReason[];
}

export type EnvelopeAnimationStyle =
  | "wax-break"
  | "flap-lift"
  | "silk-slide"
  | "petal-unfold"
  | "golden-glow";

export interface OpenWhenLetter {
  id: string;
  title: string;
  promptTag: string;
  body: string;
  signature: string;
  accentColor: string;
  animationStyle: EnvelopeAnimationStyle;
}

export interface PersonalReplyFields {
  personalMessage: string;
  newYearWishForMe: string;
  biggestWishForUs2027: string;
  neverToldMe: string;
  improveTogether: string;
  promiseFor2027: string;
  favouriteMoment2026: string;
  messageForFutureSelves: string;
}

export interface BucketListItem {
  id: string;
  title: string;
  category: string;
  isCustom?: boolean;
  selectedByGuest?: boolean;
}

export interface BucketListSelection {
  selectedIds: string[];
  customIdeas: BucketListItem[];
}

export type SubmissionState =
  | "idle"
  | "submitting"
  | "preview_saved"
  | "delivered"
  | "error";

export interface SubmissionStatus {
  state: SubmissionState;
  mode: "local-preview" | "mongodb" | "database" | "supabase";
  message: string;
  updatedAt: string | null;
  submissionId: string | null;
}

export interface Phase3SessionSubmission {
  sessionId: string;
  quizAnswers: QuizAnswerRecord[];
  gamePreferences: GamePreferences;
  discoveredWishIds: string[];
  scratchedRewardIds: string[];
  openedEnvelopeIds: string[];
  personalReply: PersonalReplyFields;
  bucketList: BucketListSelection;
  submittedAt: string | null;
}

export interface Phase3ContentBundle {
  quizQuestions: QuizQuestion[];
  thisOrThatPrompts: ThisOrThatPrompt[];
  wishes27: NewYearWish27[];
  scratchRewards: ScratchReward[];
  giftBox: GiftBoxContent;
  openWhenLetters: OpenWhenLetter[];
  bucketListItems: BucketListItem[];
}

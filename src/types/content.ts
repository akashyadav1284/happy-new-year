/**
 * Central Content Management Types — Our Universe 2027
 *
 * Designed so local development placeholders can later be swapped for
 * authenticated Supabase Database + Storage queries in Phase 4 without
 * refactoring UI components.
 */

export interface MemoryPhoto {
  id: string;
  /** Path to image (local dev placeholder or Supabase signed URL in Phase 4) */
  src: string;
  title: string;
  /** Formatted display date, e.g. "14 February 2026" */
  date: string;
  /** Short handwritten Polaroid caption */
  caption: string;
  /** Longer personal story/description for the Book of Us & Gallery preview */
  description: string;
  /** Optional custom romantic quote for the book page */
  quote?: string;
  /** Optional hidden romantic note revealed when tapping the memory's heart */
  hiddenMessage?: string;
  /** Original image aspect ratio (width / height) to preserve proportions & avoid cropping faces */
  aspectRatio: number;
  order: number;
}

export interface LoveLetterContent {
  id: string;
  chapterTitle: string;
  envelopePrompt: string;
  /** Unlimited-length multi-paragraph text supporting English, Hindi, Hinglish & emojis */
  body: string;
  signature: string;
}

export interface MusicTrackContent {
  id: string;
  title: string;
  artist: string;
  /** Path to user-supplied MP3/audio file */
  audioSrc: string;
  /** Optional custom cover artwork path */
  coverArtSrc: string;
  /** Optional user-supplied page-turn sound effect path */
  pageTurnSfxSrc: string;
  defaultVolume: number;
  /** Future Phase 4 Supabase Storage bucket key */
  storageBucketPath?: string;
}

export interface QuotesContent {
  storyTransitionHeading: string;
  storyTransitionSubtitle: string;
  galleryTitle: string;
  bookChapterTitle: string;
  bookCoverTitle: string;
  bookCoverYears: string;
  phase2EndingTitle: string;
  phase2EndingSubtitle: string;
  phase2EndingCta: string;
  romanticQuotes: string[];
}

export interface UniverseContentBundle {
  memories: MemoryPhoto[];
  loveLetter: LoveLetterContent;
  music: MusicTrackContent;
  quotes: QuotesContent;
}

export interface ContentProvider {
  readonly source: "local" | "supabase";
  getContent(): Promise<UniverseContentBundle>;
  getMemories(): Promise<MemoryPhoto[]>;
  getLoveLetter(): Promise<LoveLetterContent>;
  getMusicTrack(): Promise<MusicTrackContent>;
  getQuotes(): Promise<QuotesContent>;
}

import { MEMORIES_DATA } from "@/data/memories.data";
import { LOVE_LETTER_DATA } from "@/data/loveLetter.data";
import { MUSIC_DATA } from "@/data/music.data";
import { QUOTES_DATA } from "@/data/quotes.data";
import { QUIZ_QUESTIONS_DATA } from "@/data/quiz.data";
import { THIS_OR_THAT_DATA } from "@/data/miniGames.data";
import { WISHES_27_DATA } from "@/data/wishes27.data";
import { SCRATCH_REWARDS_DATA } from "@/data/scratchCards.data";
import { GIFT_BOX_DATA } from "@/data/giftBox.data";
import { OPEN_WHEN_LETTERS_DATA } from "@/data/openWhen.data";
import { BUCKET_LIST_DATA } from "@/data/bucketList.data";
import type {
  ContentProvider,
  LoveLetterContent,
  MemoryPhoto,
  MusicTrackContent,
  QuotesContent,
  UniverseContentBundle,
} from "@/types/content";
import type { Phase3ContentBundle } from "@/types/phase3";

/**
 * Local Content Provider (Phase 2 & Phase 3)
 *
 * Supplies structured local placeholders and assets while keeping a clean
 * async contract so Phase 4 can swap in a SupabaseContentProvider seamlessly.
 */
class LocalContentProvider implements ContentProvider {
  readonly source = "local" as const;

  async getMemories(): Promise<MemoryPhoto[]> {
    return [...MEMORIES_DATA].sort((a, b) => a.order - b.order);
  }

  async getLoveLetter(): Promise<LoveLetterContent> {
    return LOVE_LETTER_DATA;
  }

  async getMusicTrack(): Promise<MusicTrackContent> {
    return MUSIC_DATA;
  }

  async getQuotes(): Promise<QuotesContent> {
    return QUOTES_DATA;
  }

  async getContent(): Promise<UniverseContentBundle> {
    const [memories, loveLetter, music, quotes] = await Promise.all([
      this.getMemories(),
      this.getLoveLetter(),
      this.getMusicTrack(),
      this.getQuotes(),
    ]);
    return { memories, loveLetter, music, quotes };
  }

  async getPhase3Content(): Promise<Phase3ContentBundle> {
    return getPhase3ContentSync();
  }
}

export const localContentProvider: ContentProvider = new LocalContentProvider();

export function getLocalContentSync(): UniverseContentBundle {
  return {
    memories: [...MEMORIES_DATA].sort((a, b) => a.order - b.order),
    loveLetter: LOVE_LETTER_DATA,
    music: MUSIC_DATA,
    quotes: QUOTES_DATA,
  };
}

export function getPhase3ContentSync(): Phase3ContentBundle {
  return {
    quizQuestions: [...QUIZ_QUESTIONS_DATA].sort((a, b) => a.order - b.order),
    thisOrThatPrompts: [...THIS_OR_THAT_DATA],
    wishes27: [...WISHES_27_DATA],
    scratchRewards: [...SCRATCH_REWARDS_DATA].sort((a, b) => a.order - b.order),
    giftBox: GIFT_BOX_DATA,
    openWhenLetters: [...OPEN_WHEN_LETTERS_DATA],
    bucketListItems: [...BUCKET_LIST_DATA],
  };
}

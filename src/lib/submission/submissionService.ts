import type {
  BucketListSelection,
  GamePreferences,
  PersonalReplyFields,
  Phase3SessionSubmission,
  QuizAnswerRecord,
  SubmissionStatus,
} from "@/types/phase3";

/**
 * Submission Service (Phase 4 MongoDB + Local Preview Fallback)
 *
 * - Voluntary submissions send to Next.js API routes backed by MongoDB Atlas.
 * - Drafts stay strictly in local sessionStorage until the user explicitly submits.
 * - If MongoDB is not configured (e.g. local preview before `npm run setup`),
 *   cleanly falls back to labelled Local Preview Mode without claiming delivery.
 */
export interface SubmissionService {
  readonly mode: "local-preview" | "mongodb";
  getSessionId(): string;
  loadDraft(): Phase3SessionSubmission;
  saveDraft(partial: Partial<Phase3SessionSubmission>): Phase3SessionSubmission;
  clearDraft(): Phase3SessionSubmission;
  submitQuiz(
    sessionId: string,
    answers: QuizAnswerRecord[],
    dbConfigured: boolean
  ): Promise<SubmissionStatus>;
  submitAll(
    payload: Phase3SessionSubmission,
    options?: { simulateFailure?: boolean; dbConfigured?: boolean }
  ): Promise<SubmissionStatus>;
  syncGames(
    sessionId: string,
    gamePreferences: GamePreferences,
    dbConfigured: boolean
  ): Promise<void>;
  syncBucketList(
    bucketList: BucketListSelection,
    dbConfigured: boolean
  ): Promise<void>;
  submitBucketList(
    bucketList: BucketListSelection,
    dbConfigured: boolean
  ): Promise<{ ok: boolean; mode: "mongodb" | "local-preview"; error?: string }>;
  submitWish(text: string, dbConfigured: boolean): Promise<boolean>;
}

const SESSION_KEY = "our_universe_2027_phase3_preview_session";

export const EMPTY_PERSONAL_REPLY: PersonalReplyFields = {
  personalMessage: "",
  newYearWishForMe: "",
  biggestWishForUs2027: "",
  neverToldMe: "",
  improveTogether: "",
  promiseFor2027: "",
  favouriteMoment2026: "",
  messageForFutureSelves: "",
};

export const DEFAULT_GAME_PREFS: GamePreferences = {
  catchHeartHighScore: 0,
  memoryMatchBestMoves: null,
  connectHeartsCompleted: false,
  thisOrThatChoices: [],
};

export const DEFAULT_BUCKET_LIST: BucketListSelection = {
  selectedIds: [],
  customIdeas: [],
};

function generateSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `preview-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

function createEmptySubmission(sessionId: string): Phase3SessionSubmission {
  return {
    sessionId,
    quizAnswers: [],
    gamePreferences: { ...DEFAULT_GAME_PREFS, thisOrThatChoices: [] },
    discoveredWishIds: [],
    scratchedRewardIds: [],
    openedEnvelopeIds: [],
    personalReply: { ...EMPTY_PERSONAL_REPLY },
    bucketList: { selectedIds: [], customIdeas: [] },
    submittedAt: null,
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    globalThis.clearTimeout(timer);
  }
}

class HybridSubmissionService implements SubmissionService {
  readonly mode = "mongodb" as const;
  private memoryFallback: Phase3SessionSubmission | null = null;
  private cachedSessionId: string | null = null;

  getSessionId(): string {
    if (this.cachedSessionId) return this.cachedSessionId;
    if (typeof window !== "undefined") {
      try {
        const raw = window.sessionStorage.getItem(SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<Phase3SessionSubmission>;
          if (parsed.sessionId) {
            this.cachedSessionId = parsed.sessionId;
            return parsed.sessionId;
          }
        }
      } catch {
        // Ignore sessionStorage restrictions
      }
    }
    const id = generateSessionId();
    this.cachedSessionId = id;
    return id;
  }

  loadDraft(): Phase3SessionSubmission {
    const sid = this.getSessionId();
    if (typeof window !== "undefined") {
      try {
        const raw = window.sessionStorage.getItem(SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<Phase3SessionSubmission>;
          const base = createEmptySubmission(parsed.sessionId ?? sid);
          const merged: Phase3SessionSubmission = {
            ...base,
            ...parsed,
            gamePreferences: {
              ...base.gamePreferences,
              ...(parsed.gamePreferences ?? {}),
            },
            personalReply: {
              ...base.personalReply,
              ...(parsed.personalReply ?? {}),
            },
            bucketList: {
              ...base.bucketList,
              ...(parsed.bucketList ?? {}),
            },
          };
          this.memoryFallback = merged;
          return merged;
        }
      } catch {
        // Ignore
      }
    }
    if (!this.memoryFallback) {
      this.memoryFallback = createEmptySubmission(sid);
    }
    return this.memoryFallback;
  }

  saveDraft(partial: Partial<Phase3SessionSubmission>): Phase3SessionSubmission {
    const current = this.loadDraft();
    const next: Phase3SessionSubmission = {
      ...current,
      ...partial,
      gamePreferences: partial.gamePreferences
        ? { ...current.gamePreferences, ...partial.gamePreferences }
        : current.gamePreferences,
      personalReply: partial.personalReply
        ? { ...current.personalReply, ...partial.personalReply }
        : current.personalReply,
      bucketList: partial.bucketList
        ? { ...current.bucketList, ...partial.bucketList }
        : current.bucketList,
    };
    this.memoryFallback = next;
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
    }
    return next;
  }

  clearDraft(): Phase3SessionSubmission {
    const fresh = createEmptySubmission(this.getSessionId());
    this.memoryFallback = fresh;
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(fresh));
      } catch {
        // Ignore
      }
    }
    return fresh;
  }

  async submitQuiz(
    sessionId: string,
    answers: QuizAnswerRecord[],
    dbConfigured: boolean
  ): Promise<SubmissionStatus> {
    if (!dbConfigured) {
      return {
        state: "preview_saved",
        mode: "local-preview",
        message:
          "Local Preview Mode: Saved in this session only. Connect MongoDB Atlas to deliver answers to Akash.",
        updatedAt: new Date().toISOString(),
        submissionId: `preview-quiz-${sessionId.slice(0, 8)}`,
      };
    }

    const submissionId = `quiz-${sessionId}-${Date.now()}`;
    try {
      const res = await fetchWithTimeout(
        "/api/submissions/quiz",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ submissionId, sessionId, answers }),
        },
        12000
      );
      const data = (await res.json()) as {
        error?: string;
        submissionId?: string;
        submittedAt?: string;
      };
      if (!res.ok) {
        return {
          state: "error",
          mode: "local-preview",
          message:
            data.error ||
            "Could not deliver your quiz answers right now. Your answers are preserved—please try again.",
          updatedAt: null,
          submissionId: null,
        };
      }

      return {
        state: "delivered",
        mode: "supabase",
        message:
          "Delivered privately to Akash! Every single answer is safely saved. ♡",
        updatedAt: data.submittedAt ?? new Date().toISOString(),
        submissionId: data.submissionId ?? submissionId,
      };
    } catch {
      return {
        state: "error",
        mode: "local-preview",
        message:
          "Network interruption while submitting quiz. Your answers are safely preserved—please retry.",
        updatedAt: null,
        submissionId: null,
      };
    }
  }

  async submitAll(
    payload: Phase3SessionSubmission,
    options?: { simulateFailure?: boolean; dbConfigured?: boolean }
  ): Promise<SubmissionStatus> {
    if (options?.simulateFailure) {
      await new Promise((resolve) => globalThis.setTimeout(resolve, 400));
      return {
        state: "error",
        mode: "local-preview",
        message:
          "Preview check: Simulated connection interruption. Your letter draft is safely kept—tap to try again.",
        updatedAt: new Date().toISOString(),
        submissionId: null,
      };
    }

    if (!options?.dbConfigured) {
      await new Promise((resolve) => globalThis.setTimeout(resolve, 500));
      const now = new Date().toISOString();
      this.saveDraft({ ...payload, submittedAt: now });
      return {
        state: "preview_saved",
        mode: "local-preview",
        message:
          "Local Preview Mode: Sealed in temporary session memory. Configure MongoDB Atlas to deliver directly to Akash.",
        updatedAt: now,
        submissionId: `preview-${payload.sessionId.slice(0, 8)}`,
      };
    }

    const submissionId = `reply-${payload.sessionId}-${Date.now()}`;
    try {
      const res = await fetchWithTimeout(
        "/api/submissions/reply",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            submissionId,
            sessionId: payload.sessionId,
            personalReply: payload.personalReply,
          }),
        },
        12000
      );
      const data = (await res.json()) as {
        error?: string;
        submissionId?: string;
        submittedAt?: string;
      };
      if (!res.ok) {
        return {
          state: "error",
          mode: "local-preview",
          message:
            data.error ||
            "Could not deliver your letter right now. Your draft is safely preserved—please retry.",
          updatedAt: null,
          submissionId: null,
        };
      }

      const now = data.submittedAt ?? new Date().toISOString();
      this.saveDraft({ ...payload, submittedAt: now });
      return {
        state: "delivered",
        mode: "supabase",
        message:
          "Your letter has been safely delivered to Akash's private inbox. ♡",
        updatedAt: now,
        submissionId: data.submissionId ?? submissionId,
      };
    } catch {
      return {
        state: "error",
        mode: "local-preview",
        message:
          "Network error while sending your letter. Your draft is safely preserved—please retry.",
        updatedAt: null,
        submissionId: null,
      };
    }
  }

  async syncGames(
    sessionId: string,
    gamePreferences: GamePreferences,
    dbConfigured: boolean
  ): Promise<void> {
    if (!dbConfigured) return;
    try {
      await fetchWithTimeout(
        "/api/submissions/games",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, gamePreferences }),
        },
        8000
      );
    } catch {
      // Non-blocking sync
    }
  }

  async syncBucketList(
    bucketList: BucketListSelection,
    dbConfigured: boolean
  ): Promise<void> {
    if (!dbConfigured) return;
    try {
      await fetchWithTimeout(
        "/api/submissions/bucket-list",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bucketList),
        },
        8000
      );
    } catch {
      // Non-blocking sync
    }
  }

  async submitBucketList(
    bucketList: BucketListSelection,
    dbConfigured: boolean
  ): Promise<{ ok: boolean; mode: "mongodb" | "local-preview"; error?: string }> {
    if (!dbConfigured) {
      return { ok: true, mode: "local-preview" };
    }
    try {
      const res = await fetchWithTimeout(
        "/api/submissions/bucket-list",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...bucketList, finalized: true }),
        },
        12000
      );
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        return {
          ok: false,
          mode: "mongodb",
          error: data.error || "Could not deliver your 2027 demands right now.",
        };
      }
      return { ok: true, mode: "mongodb" };
    } catch {
      return {
        ok: false,
        mode: "mongodb",
        error: "Slow connection or timeout while delivering your demands. Please retry.",
      };
    }
  }

  async submitWish(text: string, dbConfigured: boolean): Promise<boolean> {
    if (!dbConfigured) return false;
    try {
      const res = await fetchWithTimeout(
        "/api/submissions/wishes",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        },
        8000
      );
      return res.ok;
    } catch {
      return false;
    }
  }
}

export const submissionService: SubmissionService = new HybridSubmissionService();

export function upsertQuizAnswer(
  existing: QuizAnswerRecord[],
  record: QuizAnswerRecord
): QuizAnswerRecord[] {
  const idx = existing.findIndex((item) => item.questionId === record.questionId);
  if (idx === -1) return [...existing, record];
  const copy = [...existing];
  copy[idx] = record;
  return copy;
}

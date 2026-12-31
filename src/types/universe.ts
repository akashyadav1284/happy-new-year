export type ExperienceStage =
  | "loading"
  | "unlock"
  | "portal"
  | "newyear"
  | "hero"
  | "story-transition"
  | "memories-gallery"
  | "love-book"
  | "love-letter"
  | "phase2-ending"
  | "quiz-entrance"
  | "love-quiz"
  | "mini-games"
  | "wishing-garden"
  | "scratch-cards"
  | "gift-box"
  | "open-when"
  | "her-reply"
  | "bucket-list"
  | "phase3-ending"
  | "our-forever";

export type NewYearPhase =
  | "approaching-2026"
  | "countdown-idle"
  | "cracking-6"
  | "reconstructing-7"
  | "celebrating-2027";

export type PerformanceTier = "high" | "balanced" | "minimal";

export interface DeviceCapabilities {
  webglSupported: boolean;
  prefersReducedMotion: boolean;
  isTouchDevice: boolean;
  isMobileViewport: boolean;
  tier: PerformanceTier;
  dpr: [number, number];
  particleCount: number;
  petalCount: number;
  fireworkDensity: number;
}

export interface CountdownBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPastMidnight: boolean;
  totalRemainingMs: number;
}

export interface PointerOffset {
  /** Normalized horizontal offset (-1 to 1) */
  x: number;
  /** Normalized vertical offset (-1 to 1) */
  y: number;
}

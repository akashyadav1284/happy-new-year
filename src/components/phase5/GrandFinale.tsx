"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Heart,
  RotateCcw,
  ArrowRight,
  SkipForward,
  Lock,
  Gift,
  BookOpen,
  PenTool,
  Award,
  Clock,
} from "lucide-react";
import { GlassHeartFallback } from "@/components/GlassHeart";
import { computeCountdown } from "@/components/Countdown";
import { LoveCertificateGenerator } from "@/components/phase5/LoveCertificateGenerator";
import type { GrandFinaleStep } from "@/components/phase5/GrandFinale3D";
import type { MemoryPhoto } from "@/types/content";
import type { CountdownBreakdown } from "@/types/universe";
import { UNIVERSE_CONFIG } from "@/config/universe.config";

const MEMORY_LINES = [
  "Every smile.",
  "Every conversation.",
  "Every little fight.",
  "Every beautiful memory.",
  "All of it means more because it's with you.",
];

const STEP_ORDER: GrandFinaleStep[] = [
  "seq1-universe",
  "seq2-memories",
  "seq3-heart",
  "seq4-touch",
  "seq5-fireworks",
  "final-message",
  "midnight-surprise",
  "certificate",
  "final-ending",
];

export interface GrandFinaleOverlayProps {
  step: GrandFinaleStep;
  onStepChange: (next: GrandFinaleStep) => void;
  memories: MemoryPhoto[];
  memoryIndex: number;
  onMemoryIndexChange: (next: number) => void;
  holdProgress: number;
  onHoldProgressChange: (next: number) => void;
  girlfriendName: string;
  authorName: string;
  finaleFinalMessage: string;
  finalCelebrationMessage: string;
  certificateQuote: string;
  certificatePhotoSrc: string;
  serverNowMs: number;
  initialMidnightUnlocked: boolean;
  initialMidnightMessage: string;
  initialMidnightPhotoSrc: string;
  webglSupported: boolean;
  reducedMotion: boolean;
  onMidnightUnlockedChange: (unlocked: boolean) => void;
  onReplayStory: () => void;
  onViewMemories: () => void;
  onSendAnotherLetter: () => void;
}

export function GrandFinaleOverlay({
  step,
  onStepChange,
  memories,
  memoryIndex,
  onMemoryIndexChange,
  holdProgress,
  onHoldProgressChange,
  girlfriendName,
  authorName,
  finaleFinalMessage,
  finalCelebrationMessage,
  certificateQuote,
  certificatePhotoSrc,
  serverNowMs,
  initialMidnightUnlocked,
  initialMidnightMessage,
  initialMidnightPhotoSrc,
  webglSupported,
  reducedMotion,
  onMidnightUnlockedChange,
  onReplayStory,
  onViewMemories,
  onSendAnotherLetter,
}: GrandFinaleOverlayProps) {
  const [seq2LineIdx, setSeq2LineIdx] = useState(0);
  const [seq2BurstKey, setSeq2BurstKey] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [autoCompletingHold, setAutoCompletingHold] = useState(false);
  const [goldenFlash, setGoldenFlash] = useState(false);

  // Server-anchored clock state (anti-tamper for 1 Jan 2027 IST)
  const [clockBase, setClockBase] = useState<{
    serverMs: number;
    perfMs: number;
  }>(() => ({
    serverMs: serverNowMs || Date.now(),
    perfMs: typeof performance !== "undefined" ? performance.now() : 0,
  }));
  const [midnightUnlocked, setMidnightUnlocked] = useState(initialMidnightUnlocked);
  const [surpriseMsg, setSurpriseMsg] = useState(initialMidnightMessage);
  const [surprisePhoto, setSurprisePhoto] = useState(initialMidnightPhotoSrc);
  const [countdown, setCountdown] = useState<CountdownBreakdown>(() =>
    computeCountdown(
      UNIVERSE_CONFIG.newYear.countdownTargetIso,
      serverNowMs || Date.now()
    )
  );

  const holdingRef = useRef(false);
  const autoHoldRef = useRef(false);
  const progressRef = useRef(0);
  const holdDoneRef = useRef(false);
  const swipeTouchStartRef = useRef<{ x: number; y: number } | null>(null);

  const vibrateSafe = useCallback((pattern: number | number[]) => {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore browser vibration blocks
      }
    }
  }, []);

  const fetchServerMidnight = useCallback(async () => {
    try {
      const res = await fetch("/api/midnight", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        serverNowMs: number;
        unlocked: boolean;
        surprise: { message: string; photoSrc: string } | null;
      };
      setClockBase({
        serverMs: data.serverNowMs,
        perfMs: performance.now(),
      });
      if (data.unlocked) {
        setMidnightUnlocked(true);
        onMidnightUnlockedChange(true);
        if (data.surprise) {
          setSurpriseMsg(data.surprise.message);
          setSurprisePhoto(data.surprise.photoSrc);
        }
      } else {
        setMidnightUnlocked(false);
        onMidnightUnlockedChange(false);
      }
    } catch {
      // Ignore transient network errors
    }
  }, [onMidnightUnlockedChange]);

  // Sync authoritative server time on mount & when opening midnight-surprise
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      void fetchServerMidnight();
    });
    return () => cancelAnimationFrame(raf);
  }, [fetchServerMidnight, step]);

  // Ticking countdown anchored to server clock + monotonic performance.now()
  useEffect(() => {
    const tick = () => {
      const elapsed =
        typeof performance !== "undefined"
          ? Math.max(0, performance.now() - clockBase.perfMs)
          : 0;
      const estimatedServerNow = clockBase.serverMs + elapsed;
      const next = computeCountdown(
        UNIVERSE_CONFIG.newYear.countdownTargetIso,
        estimatedServerNow
      );
      setCountdown(next);
      if (next.isPastMidnight && !midnightUnlocked) {
        void fetchServerMidnight();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [clockBase, fetchServerMidnight, midnightUnlocked]);

  // Sequence 2 line progression
  useEffect(() => {
    if (step !== "seq2-memories") return;
    const id = window.setInterval(() => {
      setSeq2LineIdx((prev) => (prev + 1) % MEMORY_LINES.length);
      onMemoryIndexChange((memoryIndex + 1) % Math.max(1, Math.min(6, memories.length)));
    }, 3400);
    return () => window.clearInterval(id);
  }, [memories.length, memoryIndex, onMemoryIndexChange, step]);

  // Sequence 4 3-second touch & hold heartbeat engine
  useEffect(() => {
    if (step !== "seq4-touch") {
      holdingRef.current = false;
      autoHoldRef.current = false;
      progressRef.current = 0;
      holdDoneRef.current = false;
      return;
    }

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.max(0, now - last);
      last = now;
      if (holdDoneRef.current) return;

      let next = progressRef.current;
      if (autoHoldRef.current) {
        next = Math.min(1, next + dt / (reducedMotion ? 350 : 1200));
      } else if (holdingRef.current) {
        next = Math.min(1, next + dt / 3000);
      } else if (next > 0) {
        next = Math.max(0, next - dt / 1100);
      }

      if (next !== progressRef.current) {
        progressRef.current = next;
        onHoldProgressChange(next);
        if (next >= 1 && !holdDoneRef.current) {
          holdDoneRef.current = true;
          vibrateSafe([30, 50, 75]);
          setGoldenFlash(true);
          window.setTimeout(() => {
            setGoldenFlash(false);
            onHoldProgressChange(0);
            onStepChange("seq5-fireworks");
          }, 700);
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onHoldProgressChange, onStepChange, reducedMotion, step, vibrateSafe]);

  const goNext = useCallback(() => {
    const idx = STEP_ORDER.indexOf(step);
    if (idx >= 0 && idx < STEP_ORDER.length - 1) {
      onStepChange(STEP_ORDER[idx + 1]);
    }
  }, [onStepChange, step]);

  const goPrev = useCallback(() => {
    const idx = STEP_ORDER.indexOf(step);
    if (idx > 0) {
      onStepChange(STEP_ORDER[idx - 1]);
    }
  }, [onStepChange, step]);

  const startHold = () => {
    if (holdDoneRef.current || autoHoldRef.current) return;
    holdingRef.current = true;
    setIsHolding(true);
    vibrateSafe(14);
  };

  const endHold = () => {
    if (holdDoneRef.current || autoHoldRef.current) return;
    holdingRef.current = false;
    setIsHolding(false);
  };

  const triggerTapAlternative = () => {
    if (holdDoneRef.current) return;
    autoHoldRef.current = true;
    setAutoCompletingHold(true);
    vibrateSafe(20);
  };

  const currentIdx = STEP_ORDER.indexOf(step);
  const currentMem = memories[memoryIndex] ?? memories[0];

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7 }}
      onTouchStart={(e) => {
        if (step === "seq4-touch" || step === "final-message") return;
        if (e.touches.length === 1) {
          swipeTouchStartRef.current = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY,
          };
        }
      }}
      onTouchEnd={(e) => {
        const start = swipeTouchStartRef.current;
        swipeTouchStartRef.current = null;
        if (!start || e.changedTouches.length === 0) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) goNext();
          else goPrev();
        }
      }}
      className="relative z-20 min-h-dvh w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-16 pb-6 safe-inset-padding"
      aria-label="Our Forever Grand Finale"
    >
      {/* Golden flash transition during Sequence 4 completion */}
      {goldenFlash && (
        <div
          className="pointer-events-none fixed inset-0 z-50 bg-gradient-to-b from-[#FFF8FB] via-[#E8C5A0]/85 to-[#FFB7D5] animate-pulse"
          aria-hidden="true"
        />
      )}

      {/* Top Subtle Chapter Progress & Quick Controls */}
      <div className="mobile-portrait-shell flex items-center justify-between gap-2 z-30">
        <span className="liquid-glass-pill rounded-full px-3 py-1.5 text-[10px] sm:text-xs font-sans uppercase tracking-[0.2em] text-[#E8C5A0]">
          Our Forever • {currentIdx + 1}/{STEP_ORDER.length}
        </span>

        <div className="flex items-center gap-1.5">
          {step !== "seq1-universe" && (
            <button
              type="button"
              onClick={() => onStepChange("seq1-universe")}
              aria-label="Replay Grand Finale"
              className="liquid-glass-pill min-h-[44px] min-w-[44px] rounded-full px-3 text-xs font-sans text-[#FFE4EF] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Replay</span>
            </button>
          )}
          {step !== "final-ending" && (
            <button
              type="button"
              onClick={goNext}
              aria-label="Skip to next finale sequence"
              className="liquid-glass-pill min-h-[44px] min-w-[44px] rounded-full px-3 text-xs font-sans text-[#FFF8FB] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>Skip</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Centered Portrait Content Stage */}
      <div className="mobile-portrait-shell my-auto py-4 flex flex-col items-center justify-center text-center">
        <AnimatePresence mode="wait">
          {/* SEQUENCE 1 — THE SILENT UNIVERSE */}
          {step === "seq1-universe" && (
            <motion.div
              key="seq1"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.8 }}
              className="w-full space-y-6 py-8"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF8FB]/12 border border-[#FFB7D5]/30 px-4 py-1.5 text-[11px] uppercase tracking-[0.24em] text-[#E8C5A0]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>The Silent Universe</span>
              </div>

              <h2 className="font-serif italic text-3xl sm:text-4xl text-[#FFF8FB] text-glow-rose leading-snug">
                Before this little journey ends...
              </h2>
              <p className="font-serif text-xl sm:text-2xl text-[#FFE4EF]/90 leading-relaxed">
                There is something I want you to know.
              </p>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={goNext}
                  className="liquid-glass-pill min-h-[44px] inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-sans font-semibold text-[#FFF8FB] hover:scale-[1.03] active:scale-95 transition-all cursor-pointer"
                >
                  <span>Look Into Our Memories</span>
                  <ArrowRight className="w-4 h-4 text-[#FFB7D5]" />
                </button>
              </div>
            </motion.div>
          )}

          {/* SEQUENCE 2 — OUR MEMORIES */}
          {step === "seq2-memories" && (
            <motion.div
              key="seq2"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="w-full flex flex-col items-center gap-5"
            >
              <AnimatePresence mode="wait">
                <motion.p
                  key={seq2LineIdx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.55 }}
                  className="font-serif italic text-2xl sm:text-3xl text-[#FFF8FB] text-glow-rose min-h-[64px] flex items-center justify-center px-2"
                >
                  {MEMORY_LINES[seq2LineIdx]}
                </motion.p>
              </AnimatePresence>

              {/* Mobile-friendly Polaroid card (2D fallback + double-tap heart burst) */}
              {currentMem && (
                <div
                  onDoubleClick={() => setSeq2BurstKey((k) => k + 1)}
                  onClick={() => {
                    onMemoryIndexChange((memoryIndex + 1) % Math.max(1, Math.min(6, memories.length)));
                    setSeq2LineIdx((prev) => (prev + 1) % MEMORY_LINES.length);
                  }}
                  className={`relative w-full max-w-[260px] rounded-2xl bg-[#FFF8FB] p-3 pb-5 shadow-2xl border border-[#FFB7D5]/60 cursor-pointer ${
                    webglSupported ? "bg-[#FFF8FB]/92 backdrop-blur-md" : ""
                  }`}
                >
                  {seq2BurstKey > 0 && (
                    <motion.div
                      key={seq2BurstKey}
                      initial={{ opacity: 1, scale: 0.6 }}
                      animate={{ opacity: 0, scale: 1.7 }}
                      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
                    >
                      <Heart className="w-14 h-14 text-[#FF699E] fill-[#FF699E]" />
                    </motion.div>
                  )}
                  <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#FFE4EF] flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentMem.src}
                      alt={currentMem.title}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <p className="mt-2.5 font-script text-2xl text-[#D6336C]">
                    {currentMem.title}
                  </p>
                  <p className="text-[11px] font-sans text-[#261327]/65">
                    Tap photo to cycle • Double-tap for hearts
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={goNext}
                className="liquid-glass-pill min-h-[44px] inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-sans font-semibold text-[#FFF8FB] cursor-pointer"
              >
                <span>See What They Form</span>
                <ArrowRight className="w-4 h-4 text-[#FFB7D5]" />
              </button>
            </motion.div>
          )}

          {/* SEQUENCE 3 — PARTICLE HEART & INFINITY */}
          {step === "seq3-heart" && (
            <motion.div
              key="seq3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full flex flex-col items-center gap-5"
            >
              {!webglSupported && <GlassHeartFallback size={160} />}

              <div className="mt-28 sm:mt-32 liquid-glass rounded-3xl px-6 py-5 w-full">
                <p className="font-script text-3xl sm:text-4xl text-[#FFB7D5]">
                  {authorName} ♡ {girlfriendName}
                </p>
                <p className="mt-1 font-serif text-xl text-[#E8C5A0]">∞</p>
                <p className="mt-2 text-xs sm:text-sm font-sans text-[#FFE4EF]/85">
                  Every memory swirls together into one beating universe.
                </p>
              </div>

              <button
                type="button"
                onClick={goNext}
                className="liquid-glass-pill min-h-[44px] inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-sans font-semibold text-[#FFF8FB] cursor-pointer"
              >
                <Heart className="w-4 h-4 text-[#FF699E] fill-[#FF699E]" />
                <span>Come Closer</span>
              </button>
            </motion.div>
          )}

          {/* SEQUENCE 4 — THE FINAL TOUCH (3-Second Hold -> Fireworks) */}
          {step === "seq4-touch" && (
            <motion.div
              key="seq4"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="w-full flex flex-col items-center gap-5"
            >
              <h2 className="font-serif italic text-2xl sm:text-3xl text-[#FFF8FB] text-glow-rose">
                Place your finger on my heart.
              </h2>

              <div
                role="button"
                tabIndex={0}
                aria-label="Press and hold for 3 seconds to ignite fireworks"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold();
                }}
                onPointerUp={endHold}
                onPointerLeave={endHold}
                onPointerCancel={endHold}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    startHold();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === " " || e.key === "Enter") endHold();
                }}
                className="relative w-52 h-52 rounded-full flex items-center justify-center touch-none select-none cursor-pointer"
              >
                {/* Expanding glowing ring */}
                <div
                  className="pointer-events-none absolute inset-2 rounded-full border-2 border-[#E8C5A0]/50 transition-transform duration-150"
                  style={{
                    transform: `scale(${1 + holdProgress * 0.28})`,
                    opacity: 0.35 + holdProgress * 0.65,
                  }}
                />
                <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
                  <circle
                    cx="100"
                    cy="100"
                    r="86"
                    fill="none"
                    stroke="rgba(255,183,213,0.22)"
                    strokeWidth="4"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r="86"
                    fill="none"
                    stroke="#E8C5A0"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 86}
                    strokeDashoffset={2 * Math.PI * 86 * (1 - holdProgress)}
                  />
                </svg>

                <div className="absolute flex flex-col items-center gap-1.5">
                  <Heart
                    className={`w-12 h-12 text-[#FF699E] fill-[#FF699E] transition-transform ${
                      isHolding || autoCompletingHold ? "scale-125" : "animate-pulse"
                    }`}
                  />
                  <span className="text-xs font-sans font-semibold text-[#FFF8FB]">
                    {Math.round(holdProgress * 100)}%
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={triggerTapAlternative}
                className="liquid-glass-pill min-h-[44px] rounded-full px-5 py-2.5 text-xs font-sans text-[#FFE4EF] cursor-pointer"
              >
                Or tap gently to ignite ♡
              </button>
            </motion.div>
          )}

          {/* SEQUENCE 5 — HAPPY NEW YEAR 2027 */}
          {step === "seq5-fireworks" && (
            <motion.div
              key="seq5"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="w-full space-y-5"
            >
              <div className="liquid-glass rounded-[34px] p-7 sm:p-9 shadow-2xl space-y-4">
                <p className="text-xs font-sans uppercase tracking-[0.24em] text-[#E8C5A0] font-semibold">
                  {authorName} ❤️ {girlfriendName} — Forever &amp; Always
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#FFF8FB] text-glow-gold tracking-tight">
                  HAPPY NEW YEAR 2027
                </h2>
                <p className="font-script text-4xl sm:text-5xl text-[#FFB7D5]">
                  Meri {girlfriendName} ♡
                </p>
                <p className="font-serif italic text-base sm:text-lg text-[#FFE4EF]/90 leading-relaxed">
                  {finalCelebrationMessage}
                </p>
              </div>

              <button
                type="button"
                onClick={goNext}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white px-7 py-3.5 text-sm font-sans font-semibold shadow-xl cursor-pointer"
              >
                <span>Read My Final Letter</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {/* SEQUENCE 6 — FINAL ROMANTIC MESSAGE */}
          {step === "final-message" && (
            <motion.div
              key="final-msg"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="w-full space-y-4"
            >
              <div className="rounded-[32px] bg-[#FFF8FB]/94 backdrop-blur-xl border-2 border-[#E8C5A0]/70 p-6 sm:p-8 text-left text-[#261327] shadow-2xl max-h-[66dvh] overflow-y-auto">
                <p className="text-[11px] font-sans uppercase tracking-[0.22em] text-[#D6336C] font-semibold mb-3 text-center">
                  From {authorName}&apos;s Heart To {girlfriendName}
                </p>
                <div className="font-serif text-sm sm:text-base leading-relaxed whitespace-pre-wrap text-[#261327]/90">
                  {finaleFinalMessage}
                </div>
                <div className="mt-6 pt-5 border-t border-[#FFB7D5]/55 text-center space-y-1">
                  <p className="font-script text-3xl sm:text-4xl text-[#D6336C] text-glow-gold">
                    {authorName.toUpperCase()} ♡ {girlfriendName.toUpperCase()}
                  </p>
                  <p className="font-serif italic text-xs sm:text-sm text-[#D6336C]/85">
                    To infinity and beyond.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={goNext}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white px-7 py-3.5 text-sm font-sans font-semibold shadow-xl cursor-pointer"
              >
                <Gift className="w-4 h-4" />
                <span>Midnight Surprise</span>
              </button>
            </motion.div>
          )}

          {/* SEQUENCE 7 — MIDNIGHT SURPRISE (1 Jan 2027, 12:00 AM IST Server Clock) */}
          {step === "midnight-surprise" && (
            <motion.div
              key="midnight"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="w-full space-y-5"
            >
              <div className="liquid-glass rounded-[32px] p-6 sm:p-8 shadow-2xl space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF8FB]/15 border border-[#E8C5A0]/40 px-4 py-1 text-[11px] uppercase tracking-[0.22em] text-[#E8C5A0] font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>1 January 2027 • 12:00 AM IST</span>
                </div>

                {!midnightUnlocked ? (
                  <>
                    <div className="w-16 h-16 rounded-full bg-[#FFF8FB]/12 border border-[#FFB7D5]/45 mx-auto flex items-center justify-center">
                      <Lock className="w-7 h-7 text-[#E8C5A0]" />
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl text-[#FFF8FB]">
                      Locked Until Midnight
                    </h2>
                    <p className="text-xs sm:text-sm font-sans text-[#FFE4EF]/80 leading-relaxed">
                      A secret photograph and message will automatically unlock
                      here when the clock strikes midnight in India (IST).
                    </p>

                    <div className="grid grid-cols-4 gap-2 pt-2">
                      {[
                        { l: "Days", v: countdown.days },
                        { l: "Hrs", v: countdown.hours },
                        { l: "Mins", v: countdown.minutes },
                        { l: "Secs", v: countdown.seconds },
                      ].map((u) => (
                        <div
                          key={u.l}
                          className="rounded-2xl bg-[#FFF8FB]/12 border border-[#FFB7D5]/30 py-2.5"
                        >
                          <p className="font-serif text-2xl text-[#FFF8FB] tabular-nums">
                            {String(Math.max(0, u.v)).padStart(2, "0")}
                          </p>
                          <p className="text-[10px] uppercase tracking-wider text-[#FFB7D5]">
                            {u.l}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <h2 className="font-serif text-2xl sm:text-3xl text-[#FFF8FB] text-glow-gold">
                      Midnight Magic Unlocked ♡
                    </h2>
                    {surprisePhoto && (
                      <div className="w-full max-w-[240px] mx-auto rounded-2xl overflow-hidden bg-[#FFF8FB] p-2 shadow-xl">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={surprisePhoto}
                          alt="Midnight surprise keepsake"
                          className="w-full max-h-56 object-contain rounded-xl"
                        />
                      </div>
                    )}
                    <p className="font-serif italic text-base sm:text-lg text-[#FFE4EF] leading-relaxed whitespace-pre-wrap">
                      {surpriseMsg}
                    </p>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={goNext}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white px-7 py-3.5 text-sm font-sans font-semibold shadow-xl cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>Our 2027 Love Certificate</span>
              </button>
            </motion.div>
          )}

          {/* SEQUENCE 8 — OUR DIGITAL LOVE CERTIFICATE */}
          {step === "certificate" && (
            <motion.div
              key="cert"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="w-full space-y-4"
            >
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl text-[#FFF8FB]">
                  Your Keepsake Certificate
                </h2>
                <p className="text-xs font-sans text-[#FFE4EF]/80 mt-1">
                  Generated locally in 1080×1920 portrait resolution for your phone.
                </p>
              </div>

              <LoveCertificateGenerator
                girlfriendName={girlfriendName}
                authorName={authorName}
                photoSrc={certificatePhotoSrc}
                quote={certificateQuote}
              />

              <button
                type="button"
                onClick={goNext}
                className="liquid-glass-pill min-h-[44px] inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-sans font-semibold text-[#FFF8FB] cursor-pointer"
              >
                <span>To Our Forever</span>
                <ArrowRight className="w-4 h-4 text-[#FFB7D5]" />
              </button>
            </motion.div>
          )}

          {/* SEQUENCE 9 — FINAL ENDING SCREEN */}
          {step === "final-ending" && (
            <motion.div
              key="ending"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full space-y-6"
            >
              {!webglSupported && <GlassHeartFallback size={120} />}

              <div className="liquid-glass rounded-[34px] p-7 sm:p-9 space-y-4 shadow-2xl">
                <p className="text-[11px] font-sans uppercase tracking-[0.22em] text-[#E8C5A0] font-semibold">
                  {authorName} ❤️ {girlfriendName} — Forever &amp; Always
                </p>
                <p className="font-script text-3xl sm:text-4xl text-[#FFB7D5] text-glow-gold">
                  {authorName.toUpperCase()} ♡ {girlfriendName.toUpperCase()}
                </p>
                <p className="font-serif text-2xl text-[#E8C5A0]">∞</p>
                <p className="font-serif italic text-xs text-[#FFE4EF]/80">
                  To infinity and beyond.
                </p>
                <div className="font-serif text-xl sm:text-2xl text-[#FFF8FB] leading-relaxed space-y-1 pt-1">
                  <p>365 new days.</p>
                  <p>Thousands of new memories.</p>
                  <p>One favourite person.</p>
                  <p className="font-script text-4xl text-[#FFB7D5] pt-2">
                    {girlfriendName}.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 w-full max-w-xs mx-auto">
                <button
                  type="button"
                  onClick={onReplayStory}
                  className="liquid-glass-pill min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-sans font-semibold text-[#FFF8FB] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-[#FFB7D5]" />
                  <span>Replay Our Story</span>
                </button>
                <button
                  type="button"
                  onClick={onViewMemories}
                  className="liquid-glass-pill min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-sans font-semibold text-[#FFF8FB] cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#E8C5A0]" />
                  <span>View Our Memories</span>
                </button>
                <button
                  type="button"
                  onClick={onSendAnotherLetter}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white px-6 py-3 text-sm font-sans font-semibold shadow-xl cursor-pointer"
                >
                  <PenTool className="w-4 h-4" />
                  <span>Send Me Another Letter</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Subtle Bottom Footer */}
      <footer className="mobile-portrait-shell text-center pb-1">
        <p className="text-[11px] font-sans tracking-wide text-[#FFE4EF]/65">
          Made with love, by {authorName} ♡
        </p>
      </footer>
    </motion.section>
  );
}

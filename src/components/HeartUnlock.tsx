"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { UNIVERSE_CONFIG } from "@/config/universe.config";
import { GlassHeartFallback } from "@/components/GlassHeart";

export interface HeartUnlockProps {
  holdProgress: number;
  onHoldProgressChange: (progress: number) => void;
  onUnlockComplete: () => void;
  webglSupported: boolean;
  reducedMotion: boolean;
  girlfriendName?: string;
  welcomeGreeting?: string;
  welcomeSubtitle?: string;
}

export function HeartUnlock({
  holdProgress,
  onHoldProgressChange,
  onUnlockComplete,
  webglSupported,
  reducedMotion,
  girlfriendName = UNIVERSE_CONFIG.partner.girlfriendName,
  welcomeGreeting = UNIVERSE_CONFIG.unlock.greetingPrefix,
  welcomeSubtitle = UNIVERSE_CONFIG.unlock.subtitle,
}: HeartUnlockProps) {
  const [isHolding, setIsHolding] = useState(false);
  const [autoUnlocking, setAutoUnlocking] = useState(false);
  const [releasedEarly, setReleasedEarly] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);

  const holdingRef = useRef(false);
  const autoRef = useRef(false);
  const unlockedRef = useRef(false);
  const progressRef = useRef(0);
  const milestoneVibratedRef = useRef(false);
  const onProgressRef = useRef(onHoldProgressChange);
  const onUnlockRef = useRef(onUnlockComplete);

  useEffect(() => {
    onProgressRef.current = onHoldProgressChange;
    onUnlockRef.current = onUnlockComplete;
  }, [onHoldProgressChange, onUnlockComplete]);

  const vibrateSafe = useCallback((pattern: number | number[]) => {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore vibration permission errors
      }
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    const holdDuration = UNIVERSE_CONFIG.unlock.holdDurationMs;

    const tick = (now: number) => {
      const dt = Math.max(0, now - lastTime);
      lastTime = now;

      if (unlockedRef.current) return;

      let next = progressRef.current;

      if (autoRef.current) {
        const autoSpeed = reducedMotion ? 1000 / 350 : 1000 / 1200;
        next = Math.min(1, next + (dt / 1000) * autoSpeed);
      } else if (holdingRef.current) {
        next = Math.min(1, next + dt / holdDuration);
      } else if (next > 0) {
        // Gentle decay when released early
        next = Math.max(0, next - dt / 1100);
      }

      if (next !== progressRef.current) {
        progressRef.current = next;
        onProgressRef.current(next);

        if (next >= 0.5 && !milestoneVibratedRef.current) {
          milestoneVibratedRef.current = true;
          vibrateSafe(14);
        } else if (next < 0.25) {
          milestoneVibratedRef.current = false;
        }
      }

      if (next >= 1 && !unlockedRef.current) {
        unlockedRef.current = true;
        holdingRef.current = false;
        autoRef.current = false;
        setIsHolding(false);
        setIsUnlocked(true);
        vibrateSafe([25, 40, 45]);
        onUnlockRef.current();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, vibrateSafe]);

  const startHold = useCallback(() => {
    if (unlockedRef.current || autoRef.current) return;
    holdingRef.current = true;
    setIsHolding(true);
    setReleasedEarly(false);
    vibrateSafe(10);
  }, [vibrateSafe]);

  const endHold = useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setIsHolding(false);
    if (progressRef.current > 0.08 && progressRef.current < 1 && !autoRef.current) {
      setReleasedEarly(true);
    }
  }, []);

  useEffect(() => {
    window.addEventListener("pointerup", endHold);
    window.addEventListener("pointercancel", endHold);
    window.addEventListener("blur", endHold);
    return () => {
      window.removeEventListener("pointerup", endHold);
      window.removeEventListener("pointercancel", endHold);
      window.removeEventListener("blur", endHold);
    };
  }, [endHold]);

  const handleAccessibleUnlock = useCallback(() => {
    if (unlockedRef.current) return;
    setAutoUnlocking(true);
    setReleasedEarly(false);
    autoRef.current = true;
    vibrateSafe(12);
  }, [vibrateSafe]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (!e.repeat) startHold();
      }
    },
    [startHold]
  );

  const handleKeyUp = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        endHold();
      }
    },
    [endHold]
  );

  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - holdProgress);

  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.06, transition: { duration: 0.28, ease: "easeOut" } }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className={`relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] select-none ${
        isUnlocked ? "pointer-events-none" : ""
      }`}
      aria-label="Unlock Our Universe"
    >
      {/* Environmental glow that responds to hold progress */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-200"
        style={{
          opacity: 0.12 + holdProgress * 0.65,
          background:
            "radial-gradient(circle at 50% 50%, rgba(255,105,158,0.45) 0%, rgba(232,197,160,0.16) 35%, transparent 72%)",
        }}
        aria-hidden="true"
      />

      {/* Top Romantic Greeting */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.1 }}
        className="relative z-10 text-center max-w-md pt-1 shrink-0"
      >
        <h1 className="font-serif text-[clamp(1.65rem,6vw,2.75rem)] font-medium tracking-tight text-[#FFF8FB] text-glow-rose leading-tight">
          {welcomeGreeting
            .toLowerCase()
            .includes(girlfriendName.toLowerCase()) ? (
            welcomeGreeting
          ) : (
            <>
              {welcomeGreeting}{" "}
              <span className="font-script text-4xl sm:text-5xl md:text-6xl text-[#FFB7D5] font-normal">
                {girlfriendName}
              </span>{" "}
              <span className="text-[#FF699E] align-middle text-2xl sm:text-3xl">
                ♡
              </span>
            </>
          )}
        </h1>
        <p className="mt-3 font-sans text-sm sm:text-base tracking-wide text-[#FFE4EF]/85">
          {welcomeSubtitle}
        </p>
      </motion.header>

      {/* Center Interactive Heart Hold Zone */}
      <div className="relative z-10 flex items-center justify-center">
        <div
          role="button"
          tabIndex={0}
          aria-label={`${UNIVERSE_CONFIG.unlock.holdPrompt}. Press and hold Space or Enter, or touch and hold the heart.`}
          aria-pressed={isHolding}
          onPointerDown={(e) => {
            e.preventDefault();
            startHold();
          }}
          onPointerUp={endHold}
          onPointerCancel={endHold}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onContextMenu={(e) => e.preventDefault()}
          className="relative flex items-center justify-center w-[clamp(184px,52vw,248px)] h-[clamp(184px,52vw,248px)] rounded-full cursor-pointer touch-none outline-none focus-visible:ring-2 focus-visible:ring-[#FFB7D5]/80 focus-visible:ring-offset-4 focus-visible:ring-offset-[#261327]"
        >
          {/* Ambient aura ring */}
          <div
            className="pointer-events-none absolute inset-3 rounded-full transition-transform duration-150"
            style={{
              transform: `scale(${1 + holdProgress * 0.16})`,
              boxShadow: `0 0 ${28 + holdProgress * 55}px rgba(255, 105, 158, ${
                0.18 + holdProgress * 0.45
              })`,
            }}
          />

          {/* Circular Progress Ring */}
          <svg
            className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
            viewBox="0 0 232 232"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="unlockRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF8FB" />
                <stop offset="45%" stopColor="#FF699E" />
                <stop offset="100%" stopColor="#E8C5A0" />
              </linearGradient>
            </defs>
            <circle
              cx="116"
              cy="116"
              r={radius}
              fill="none"
              stroke="rgba(255, 248, 251, 0.14)"
              strokeWidth="2"
            />
            <circle
              cx="116"
              cy="116"
              r={radius}
              fill="none"
              stroke="url(#unlockRingGrad)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              style={{
                filter: "drop-shadow(0 0 12px rgba(255, 105, 158, 0.85))",
              }}
            />
          </svg>

          {!webglSupported && <GlassHeartFallback holdProgress={holdProgress} size={150} />}
        </div>
      </div>

      {/* Bottom Prompt & Accessible Alternative */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="relative z-10 flex flex-col items-center gap-3 text-center pb-2"
      >
        <p className="font-serif italic text-base sm:text-lg text-[#FFF8FB]/95 tracking-wide">
          {autoUnlocking
            ? "Opening our universe..."
            : isHolding
            ? holdProgress > 0.65
              ? "Almost there, my love..."
              : "Feel my heart beating for you..."
            : releasedEarly
            ? "Keep holding my heart for 3 seconds..."
            : UNIVERSE_CONFIG.unlock.holdPrompt}
        </p>

        {/* Accessible one-tap alternative */}
        <button
          type="button"
          onClick={handleAccessibleUnlock}
          disabled={autoUnlocking}
          className="liquid-glass-pill min-h-[44px] inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-sans text-[#FFE4EF] hover:text-[#FFF8FB] hover:border-[#FFB7D5]/60 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#E8C5A0]" />
          <span>{UNIVERSE_CONFIG.unlock.accessibleActionLabel}</span>
        </button>
      </motion.div>
    </motion.section>
  );
}

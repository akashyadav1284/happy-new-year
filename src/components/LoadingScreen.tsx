"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { UNIVERSE_CONFIG } from "@/config/universe.config";
import { GlassHeartFallback } from "@/components/GlassHeart";

export interface LoadingScreenProps {
  /** Whether WebGL canvas/assets have reported ready */
  assetsReady: boolean;
  /** Whether WebGL is supported on this device */
  webglSupported: boolean;
  /** Called once loading reaches 100% and exit fade finishes */
  onComplete: () => void;
}

export function LoadingScreen({
  assetsReady,
  webglSupported,
  onComplete,
}: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState(false);

  const progressRef = React.useRef(0);
  const completedRef = React.useRef(false);
  const assetsReadyRef = React.useRef(assetsReady);
  const onCompleteRef = React.useRef(onComplete);

  useEffect(() => {
    assetsReadyRef.current = assetsReady;
    onCompleteRef.current = onComplete;
  }, [assetsReady, onComplete]);

  const messages = UNIVERSE_CONFIG.loading.messages;
  const messageIndex = Math.min(
    messages.length - 1,
    Math.floor((progress / 100) * messages.length)
  );

  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();
    let lastTime = startTime;
    let fontsDone = false;

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        fontsDone = true;
      });
    } else {
      fontsDone = true;
    }

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const dt = Math.max(0, now - lastTime);
      lastTime = now;
      const minDone = elapsed >= UNIVERSE_CONFIG.loading.minDisplayMs;
      const timedOut = elapsed >= UNIVERSE_CONFIG.loading.fallbackTimeoutMs;
      const allReady = (assetsReadyRef.current && fontsDone && minDone) || timedOut;

      const timeProgress = Math.min(
        92,
        (elapsed / UNIVERSE_CONFIG.loading.minDisplayMs) * 92
      );

      let next = progressRef.current;
      if (timedOut) {
        next = 100;
      } else if (allReady) {
        next = Math.min(100, next + Math.max(4, dt * 0.12));
      } else {
        next = Math.max(next, Math.min(92, timeProgress));
      }

      progressRef.current = next;
      setProgress(next);

      if (next >= 100) {
        if (!completedRef.current) {
          completedRef.current = true;
          setCompleted(true);
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (!completed) return;
    const timer = window.setTimeout(() => {
      onCompleteRef.current();
    }, 520);
    return () => window.clearTimeout(timer);
  }, [completed]);

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress / 100);

  return (
    <motion.section
      initial={{ opacity: 1 }}
      animate={{ opacity: completed ? 0 : 1 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-0 z-30 flex flex-col items-center justify-center px-5 safe-inset-padding select-none overflow-y-auto ${
        completed ? "pointer-events-none" : ""
      }`}
      aria-label="Loading Our Universe 2027"
    >
      {/* Central circular progress ring framed around the 3D glass heart */}
      <div className="relative flex items-center justify-center w-[clamp(180px,48vw,240px)] h-[clamp(180px,48vw,240px)] shrink-0">
        <svg
          className="absolute inset-0 w-full h-full -rotate-90"
          viewBox="0 0 212 212"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="loadingRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFB7D5" />
              <stop offset="55%" stopColor="#FF699E" />
              <stop offset="100%" stopColor="#E8C5A0" />
            </linearGradient>
          </defs>
          <circle
            cx="106"
            cy="106"
            r={radius}
            fill="none"
            stroke="rgba(255, 248, 251, 0.1)"
            strokeWidth="1.5"
          />
          <circle
            cx="106"
            cy="106"
            r={radius}
            fill="none"
            stroke="url(#loadingRingGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeOffset}
            style={{
              filter: "drop-shadow(0 0 10px rgba(255, 105, 158, 0.65))",
            }}
          />
        </svg>

        {!webglSupported && <GlassHeartFallback size={128} />}
      </div>

      {/* Percentage & cycling romantic status */}
      <div className="mt-8 flex flex-col items-center text-center max-w-sm">
        <span className="font-sans text-xs tracking-[0.28em] uppercase text-[#E8C5A0]/90 tabular-nums">
          {Math.round(progress)}%
        </span>

        <div className="relative h-10 mt-3 flex items-center justify-center w-full">
          <AnimatePresence mode="wait">
            <motion.p
              key={messageIndex}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.42, ease: "easeOut" }}
              className="font-serif italic text-base sm:text-lg text-[#FFE4EF]/95 tracking-wide"
            >
              {messages[messageIndex]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </motion.section>
  );
}

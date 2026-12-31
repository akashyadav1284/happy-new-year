"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { UNIVERSE_CONFIG } from "@/config/universe.config";
import type { CountdownBreakdown } from "@/types/universe";

export function computeCountdown(targetIso: string, nowMs: number): CountdownBreakdown {
  const targetMs = new Date(targetIso).getTime();
  const diff = targetMs - nowMs;

  if (Number.isNaN(targetMs) || diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isPastMidnight: true,
      totalRemainingMs: 0,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    isPastMidnight: false,
    totalRemainingMs: diff,
  };
}

export interface CountdownProps {
  onMidnightReached?: () => void;
  className?: string;
}

export function Countdown({ onMidnightReached, className = "" }: CountdownProps) {
  const [breakdown, setBreakdown] = useState<CountdownBreakdown | null>(null);

  useEffect(() => {
    const update = () => {
      const next = computeCountdown(
        UNIVERSE_CONFIG.newYear.countdownTargetIso,
        Date.now()
      );
      setBreakdown(next);
      if (next.isPastMidnight) {
        onMidnightReached?.();
      }
    };

    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [onMidnightReached]);

  if (!breakdown || breakdown.isPastMidnight) {
    return null;
  }

  const units = [
    { label: "Days", value: breakdown.days },
    { label: "Hours", value: breakdown.hours },
    { label: "Mins", value: breakdown.minutes },
    { label: "Secs", value: breakdown.seconds },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7 }}
      className={`liquid-glass rounded-3xl px-4 py-3.5 sm:px-7 sm:py-4 inline-flex flex-col items-center gap-2 ${className}`}
      aria-label={`Countdown to 1 January 2027, 12:00 AM ${UNIVERSE_CONFIG.newYear.timezoneLabel}`}
    >
      <span className="font-sans text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#E8C5A0]/90">
        Until 2027 • Midnight {UNIVERSE_CONFIG.newYear.timezoneLabel}
      </span>
      <div className="flex items-center gap-3 sm:gap-5">
        {units.map((unit, idx) => (
          <React.Fragment key={unit.label}>
            <div className="flex flex-col items-center min-w-[42px] sm:min-w-[54px]">
              <span className="font-serif text-xl sm:text-3xl font-medium text-[#FFF8FB] tabular-nums tracking-tight">
                {String(unit.value).padStart(2, "0")}
              </span>
              <span className="font-sans text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-[#FFE4EF]/75 mt-0.5">
                {unit.label}
              </span>
            </div>
            {idx < units.length - 1 && (
              <span
                className="font-serif text-lg sm:text-2xl text-[#FFB7D5]/60 -mt-3"
                aria-hidden="true"
              >
                :
              </span>
            )}
          </React.Fragment>
        ))}
      </div>
    </motion.div>
  );
}

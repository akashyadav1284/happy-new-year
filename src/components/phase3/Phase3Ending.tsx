"use client";

import React from "react";
import { motion } from "framer-motion";
import { Sparkles, Heart, Lock, ArrowLeft } from "lucide-react";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

export interface Phase3EndingOverlayProps {
  finalCelebrationMessage?: string;
  onTakeToForever: () => void;
}

export function Phase3EndingOverlay({
  finalCelebrationMessage = "There's still one last surprise waiting for you...",
  onTakeToForever,
}: Phase3EndingOverlayProps) {
  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.85 }}
      className="relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-center px-4 sm:px-6 py-4 text-center pb-[max(1.25rem,env(safe-area-inset-bottom))] select-none"
      aria-label="One Last Surprise Waiting"
    >
      <div className="liquid-glass max-w-xl w-full rounded-[28px] px-6 py-8 sm:px-12 sm:py-14 shadow-2xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF8FB]/15 border border-[#FFB7D5]/35 px-4 py-1.5 text-[11px] uppercase tracking-[0.24em] text-[#E8C5A0] font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Under Our Night Sky</span>
        </div>

        <h2 className="mt-5 font-serif italic text-[clamp(1.45rem,5.5vw,2.25rem)] font-medium text-[#FFF8FB] text-glow-rose leading-snug">
          {finalCelebrationMessage}
        </h2>

        <div className="mt-7">
          <MagneticButton
            type="button"
            onClick={onTakeToForever}
            className="min-h-[48px] inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white px-8 py-3.5 text-sm sm:text-base font-sans font-semibold shadow-[0_0_40px_rgba(255,105,158,0.45)] hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
          >
            <Heart className="w-4 h-4 text-[#FF699E] fill-[#FF699E]" />
            <span>Take Me To Our Forever ♡</span>
          </MagneticButton>
        </div>
      </div>
    </motion.section>
  );
}

/**
 * Temporary Phase 5 Grand Finale Placeholder.
 */
export function ForeverPlaceholder({
  onBack,
  dbConfigured = false,
}: {
  onBack: () => void;
  dbConfigured?: boolean;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.7 }}
      className="relative z-20 min-h-dvh w-full flex flex-col items-center justify-center px-5 py-16 safe-inset-padding"
      aria-label="Phase 5 Grand Finale Coming Soon"
    >
      <div className="liquid-glass w-full max-w-lg rounded-[32px] p-8 sm:p-10 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF8FB]/15 border border-[#FFB7D5]/30 px-4 py-1.5 text-[11px] uppercase tracking-[0.24em] text-[#E8C5A0] font-semibold">
          <Lock className="w-3.5 h-3.5" />
          <span>Phase 5 • Grand Finale</span>
        </div>

        <h2 className="mt-5 font-serif text-3xl font-medium text-[#FFF8FB]">
          Our Forever Awaits
        </h2>
        <p className="mt-3 font-sans text-sm sm:text-base text-[#FFE4EF]/80 leading-relaxed">
          {dbConfigured
            ? "Your responses, wishes, and love letter have been saved securely for Akash. The Phase 5 Grand Finale will unlock soon."
            : "Everything you shared across our quiz, wishes, dreams, and personal letter is ready to sync with MongoDB and culminate in the Phase 5 Grand Finale."}
        </p>

        <div className="mt-7">
          <button
            type="button"
            onClick={onBack}
            className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-sans font-semibold text-[#FFF8FB] hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Revisit Phase 3</span>
          </button>
        </div>
      </div>
    </motion.section>
  );
}

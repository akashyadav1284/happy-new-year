"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Gift, Heart, PenTool, ArrowRight, Sparkles } from "lucide-react";
import type { GiftBoxContent, RoseReason } from "@/types/phase3";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

export interface GiftBoxOverlayProps {
  giftBox: GiftBoxContent;
  isOpen: boolean;
  selectedRose: RoseReason | null;
  webglSupported: boolean;
  onPullRibbon: () => void;
  onSelectRose: (rose: RoseReason) => void;
  onContinueToReply: () => void;
}

export function GiftBoxOverlay({
  giftBox,
  isOpen,
  selectedRose,
  webglSupported,
  onPullRibbon,
  onSelectRose,
  onContinueToReply,
}: GiftBoxOverlayProps) {
  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="pointer-events-none relative z-20 min-h-dvh w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-16 pb-6 safe-inset-padding select-none"
      aria-label="Virtual Gift Box"
    >
      <header className="pointer-events-auto text-center max-w-lg">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#D6336C]/85 font-semibold">
          Wrapped With Love
        </span>
        <h2 className="mt-1 font-serif text-2xl sm:text-4xl font-medium text-[#261327]">
          A Little Gift For You
        </h2>
        <p className="mt-1 font-sans text-xs sm:text-sm text-[#261327]/70">
          {isOpen
            ? "Tap each rose to read a reason I love you"
            : "Pull or tap the satin ribbon to unwrap"}
        </p>
      </header>

      {/* Non-WebGL 2D Fallback */}
      {!webglSupported && (
        <div className="pointer-events-auto my-4 flex flex-col items-center">
          {!isOpen ? (
            <button
              type="button"
              onClick={onPullRibbon}
              className="w-56 h-48 rounded-3xl bg-gradient-to-br from-[#FFB7D5] to-[#FF699E] border-2 border-[#E8C5A0] shadow-2xl flex flex-col items-center justify-center text-white cursor-pointer hover:scale-[1.03] transition-transform"
            >
              <Gift className="w-12 h-12" />
              <span className="mt-3 font-serif italic text-sm">
                Tap Ribbon to Unwrap
              </span>
            </button>
          ) : (
            <div className="rounded-3xl bg-[#FFF8FB]/90 border border-[#FFB7D5] p-6 text-center shadow-xl">
              <span className="text-4xl">💐</span>
              <p className="mt-2 font-serif italic text-sm text-[#D6336C]">
                A bouquet of roses, each carrying a piece of my heart.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Bottom Interactive Bouquet & Quote */}
      <div className="pointer-events-auto w-full max-w-xl flex flex-col items-center gap-3.5 mt-auto">
        {!isOpen ? (
          <MagneticButton
            type="button"
            onClick={onPullRibbon}
            className="liquid-glass-light inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm sm:text-base font-sans font-semibold text-[#D6336C] shadow-xl hover:scale-[1.03] cursor-pointer"
          >
            <Gift className="w-4 h-4" />
            <span>Untie Ribbon &amp; Open Gift ♡</span>
          </MagneticButton>
        ) : (
          <>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-serif italic text-base sm:text-xl text-[#261327] text-center whitespace-pre-line"
            >
              “{giftBox.quote}”
            </motion.p>

            {/* Interactive Rose Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {giftBox.roses.map((rose, idx) => {
                const active = selectedRose?.id === rose.id;
                return (
                  <button
                    key={rose.id}
                    type="button"
                    onClick={() => onSelectRose(rose)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-sans font-medium transition-all cursor-pointer ${
                      active
                        ? "bg-[#D6336C] text-white shadow-md scale-105"
                        : "liquid-glass-light text-[#D6336C] hover:scale-105"
                    }`}
                  >
                    <span>🌹</span>
                    <span>Rose {idx + 1}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {selectedRose && (
                <motion.div
                  key={selectedRose.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="liquid-glass-light rounded-2xl px-5 py-3.5 w-full text-center text-[#261327]"
                >
                  <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#D6336C] font-semibold">
                    <Sparkles className="w-3.5 h-3.5 text-[#E8C5A0]" />
                    <span>{selectedRose.label}</span>
                  </div>
                  <p className="mt-1 font-serif italic text-sm sm:text-base flex items-center justify-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-[#FF699E] fill-[#FF699E] shrink-0" />
                    <span>{selectedRose.reason}</span>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <MagneticButton
              type="button"
              onClick={onContinueToReply}
              className="liquid-glass-light inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-sans font-semibold text-[#D6336C] shadow-lg hover:scale-[1.03] cursor-pointer"
            >
              <PenTool className="w-4 h-4" />
              <span>Write From Your Heart ♡</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
          </>
        )}
      </div>
    </motion.section>
  );
}

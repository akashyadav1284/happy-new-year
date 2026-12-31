"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  MailOpen,
  Heart,
  X,
  ArrowRight,
  PenTool,
  Sparkles,
} from "lucide-react";
import type { EnvelopeAnimationStyle, OpenWhenLetter } from "@/types/phase3";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

export interface OpenWhenLettersProps {
  letters: OpenWhenLetter[];
  openedIds: string[];
  onOpenLetter: (id: string) => void;
  onContinueToReply: () => void;
}

function getModalVariants(style: EnvelopeAnimationStyle) {
  switch (style) {
    case "wax-break":
      return {
        initial: { opacity: 0, scale: 0.86, rotate: -2 },
        animate: { opacity: 1, scale: 1, rotate: 0 },
      };
    case "flap-lift":
      return {
        initial: { opacity: 0, y: 36, rotateX: 25 },
        animate: { opacity: 1, y: 0, rotateX: 0 },
      };
    case "silk-slide":
      return {
        initial: { opacity: 0, x: -30, scale: 0.96 },
        animate: { opacity: 1, x: 0, scale: 1 },
      };
    case "petal-unfold":
      return {
        initial: { opacity: 0, scaleY: 0.72, y: 18 },
        animate: { opacity: 1, scaleY: 1, y: 0 },
      };
    case "golden-glow":
    default:
      return {
        initial: { opacity: 0, scale: 0.92 },
        animate: { opacity: 1, scale: 1 },
      };
  }
}

export function OpenWhenLettersChapter({
  letters,
  openedIds,
  onOpenLetter,
  onContinueToReply,
}: OpenWhenLettersProps) {
  const [selected, setSelected] = useState<OpenWhenLetter | null>(null);

  const handleSelect = (letter: OpenWhenLetter) => {
    setSelected(letter);
    onOpenLetter(letter.id);
  };

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55 }}
      className="relative z-20 min-h-dvh w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-16 pb-8 safe-inset-padding select-none"
      aria-label="Open When Letters"
    >
      <header className="text-center max-w-lg">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#D6336C]/85 font-semibold">
          For Every Season • {openedIds.length} / {letters.length} Opened
        </span>
        <h2 className="mt-1 font-serif text-2xl sm:text-4xl font-medium text-[#261327]">
          Open When Letters
        </h2>
        <p className="mt-1 font-sans text-xs sm:text-sm text-[#261327]/70">
          Keep these envelopes close for every mood and moment
        </p>
      </header>

      {/* Envelopes Grid */}
      <div className="my-5 w-full max-w-4xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {letters.map((letter) => {
          const isOpened = openedIds.includes(letter.id);
          return (
            <button
              key={letter.id}
              type="button"
              onClick={() => handleSelect(letter)}
              className="group relative rounded-3xl liquid-glass-light p-5 text-left shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer overflow-hidden"
            >
              {/* Decorative Envelope Flap Triangle Line */}
              <div
                className="pointer-events-none absolute top-0 inset-x-0 h-1.5 opacity-80"
                style={{ backgroundColor: letter.accentColor }}
              />

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-sans uppercase tracking-[0.2em] text-[#D6336C]/80 font-semibold">
                    {letter.promptTag}
                  </span>
                  <h3 className="mt-1 font-serif text-base sm:text-lg font-medium text-[#261327]">
                    {letter.title}
                  </h3>
                </div>

                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-white shadow-md group-hover:scale-110 transition-transform"
                  style={{ backgroundColor: letter.accentColor }}
                >
                  {isOpened ? (
                    <MailOpen className="w-4 h-4" />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                </div>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-[11px] font-sans text-[#D6336C]">
                <Heart className="w-3 h-3 fill-[#FF699E]/45" />
                <span>{isOpened ? "Read again" : "Tap seal to open"}</span>
              </div>
            </button>
          );
        })}
      </div>

      <MagneticButton
        type="button"
        onClick={onContinueToReply}
        className="liquid-glass-light inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-sans font-semibold text-[#D6336C] shadow-xl hover:scale-[1.03] cursor-pointer"
      >
        <PenTool className="w-4 h-4" />
        <span>Now It&apos;s Your Turn, My Love ♡</span>
        <ArrowRight className="w-4 h-4" />
      </MagneticButton>

      {/* Selected Open-When Letter Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#261327]/55 backdrop-blur-lg"
            role="dialog"
            aria-modal="true"
            aria-label={selected.title}
          >
            <motion.div
              {...getModalVariants(selected.animationStyle)}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-[30px] bg-[#FFF8FB] border-2 border-[#E8C5A0]/70 p-6 sm:p-8 text-[#261327] shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#FFB7D5]/45">
                <div>
                  <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.22em] text-[#D6336C] font-semibold">
                    <Sparkles className="w-3 h-3 text-[#E8C5A0]" />
                    <span>{selected.promptTag}</span>
                  </span>
                  <h3 className="mt-1 font-serif text-xl sm:text-2xl font-medium">
                    {selected.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close letter"
                  className="p-2 rounded-full bg-[#FFE4EF] text-[#261327] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 max-h-[52dvh] overflow-y-auto pr-1">
                <p className="font-serif text-base leading-relaxed whitespace-pre-wrap text-[#261327]/90">
                  {selected.body}
                </p>
                <p className="mt-5 font-script text-3xl text-[#D6336C]">
                  {selected.signature}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

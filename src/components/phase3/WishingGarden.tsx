"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flower2,
  Sparkles,
  Eye,
  BookMarked,
  X,
  Gift,
  ArrowRight,
} from "lucide-react";
import type { NewYearWish27 } from "@/types/phase3";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

export interface WishingGardenOverlayProps {
  wishes: NewYearWish27[];
  discoveredIds: string[];
  activeWish: NewYearWish27 | null;
  webglSupported: boolean;
  onDiscoverWish: (wish: NewYearWish27) => void;
  onRevealAllWishes: () => void;
  onSubmitPersonalWish?: (text: string) => Promise<boolean>;
  onContinueToScratchCards: () => void;
}

export function WishingGardenOverlay({
  wishes,
  discoveredIds,
  activeWish,
  webglSupported,
  onDiscoverWish,
  onRevealAllWishes,
  onSubmitPersonalWish,
  onContinueToScratchCards,
}: WishingGardenOverlayProps) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [personalWishText, setPersonalWishText] = useState("");
  const [wishSavedMsg, setWishSavedMsg] = useState("");
  const [savingWish, setSavingWish] = useState(false);

  const handleSavePersonalWish = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = personalWishText.trim();
    if (!trimmed || !onSubmitPersonalWish || savingWish) return;
    setSavingWish(true);
    const ok = await onSubmitPersonalWish(trimmed);
    setSavingWish(false);
    if (ok) {
      setPersonalWishText("");
      setWishSavedMsg("Your wish was planted in our garden ♡");
      window.setTimeout(() => setWishSavedMsg(""), 3500);
    }
  };

  const discoveredCount = discoveredIds.length;
  const allDiscovered = discoveredCount >= wishes.length;

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.65 }}
      className="pointer-events-none relative z-20 min-h-dvh w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-16 pb-6 safe-inset-padding select-none"
      aria-label="Magical Wishing Garden"
    >
      {/* Header + Discovery Counter */}
      <header className="pointer-events-auto text-center max-w-xl flex flex-col items-center">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#E8C5A0] font-semibold">
          27 Wishes for 2027
        </span>
        <h2 className="mt-1 font-serif text-2xl sm:text-4xl font-medium text-[#FFF8FB] text-glow-rose">
          Magical Wishing Garden
        </h2>
        <p className="mt-1 font-sans text-xs sm:text-sm text-[#FFE4EF]/85">
          Tap any glowing flower to bloom a wish ({discoveredCount} / {wishes.length} discovered)
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-sans text-[#FFF8FB] hover:border-[#FFB7D5]/65 cursor-pointer"
          >
            <BookMarked className="w-3.5 h-3.5 text-[#E8C5A0]" />
            <span>Collected Wishes ({discoveredCount})</span>
          </button>

          {!allDiscovered && (
            <button
              type="button"
              onClick={onRevealAllWishes}
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-sans text-[#FFE4EF] hover:border-[#FFB7D5]/65 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#FFB7D5]" />
              <span>Reveal All {wishes.length} Wishes</span>
            </button>
          )}
        </div>
      </header>

      {/* Non-WebGL 2D Blooming Garden Grid Fallback */}
      {!webglSupported && (
        <div className="pointer-events-auto my-4 w-full max-w-xl grid grid-cols-5 sm:grid-cols-9 gap-2 p-4 rounded-3xl liquid-glass">
          {wishes.map((wish) => {
            const bloomed = discoveredIds.includes(wish.id);
            return (
              <button
                key={wish.id}
                type="button"
                onClick={() => onDiscoverWish(wish)}
                aria-label={`Wish ${wish.number}`}
                className={`h-10 rounded-2xl flex items-center justify-center text-xs font-semibold transition-all cursor-pointer ${
                  bloomed
                    ? "bg-[#FF699E] text-white shadow-[0_0_12px_rgba(255,105,158,0.7)]"
                    : "bg-[#FFF8FB]/15 text-[#FFE4EF] hover:bg-[#FFB7D5]/30"
                }`}
              >
                <Flower2 className="w-4 h-4 mr-0.5" />
                <span>{wish.number}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Wish Reveal Card + All 27 Surprise Banner */}
      <div className="pointer-events-auto w-full max-w-lg flex flex-col items-center gap-3 mt-auto">
        <AnimatePresence mode="wait">
          {activeWish && (
            <motion.div
              key={activeWish.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
              className="liquid-glass-light w-full rounded-3xl px-5 py-4 text-center text-[#261327] shadow-2xl"
            >
              <span className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#D6336C] font-semibold">
                Wish #{activeWish.number} of {wishes.length}
              </span>
              <p className="mt-1.5 font-serif italic text-base sm:text-lg text-[#261327]">
                “{activeWish.text}”
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {allDiscovered && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="liquid-glass rounded-2xl px-4 py-2.5 text-center text-xs font-serif italic text-[#FFE4EF] flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-[#E8C5A0] shrink-0" />
            <span>
              All 27 wishes are blooming—may 2027 carry every single one to your
              heart. ♡
            </span>
          </motion.div>
        )}

        <MagneticButton
          type="button"
          onClick={onContinueToScratchCards}
          className="liquid-glass-light inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-sans font-semibold text-[#D6336C] shadow-xl hover:scale-[1.03] cursor-pointer"
        >
          <Gift className="w-4 h-4" />
          <span>Little Surprises From Me ♡</span>
          <ArrowRight className="w-4 h-4" />
        </MagneticButton>
      </div>

      {/* Collected Wishes Gallery Modal */}
      <AnimatePresence>
        {galleryOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setGalleryOpen(false)}
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#261327]/65 backdrop-blur-lg"
            role="dialog"
            aria-modal="true"
            aria-label="Collected Wishes Gallery"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-[28px] bg-[#FFF8FB] p-6 text-[#261327] shadow-2xl border border-[#FFB7D5]"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-serif text-xl font-medium">
                    Your 2027 Wishes Bouquet
                  </h3>
                  <p className="text-xs font-sans text-[#D6336C]">
                    {discoveredCount} of {wishes.length} wishes collected
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGalleryOpen(false)}
                  aria-label="Close wishes gallery"
                  className="p-2 rounded-full bg-[#FFE4EF] text-[#261327] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-[45dvh] overflow-y-auto space-y-2 pr-1">
                {wishes.map((w) => {
                  const found = discoveredIds.includes(w.id);
                  return (
                    <div
                      key={w.id}
                      className={`rounded-2xl px-4 py-2.5 text-sm flex items-start gap-2.5 border ${
                        found
                          ? "bg-[#FFE4EF]/75 border-[#FFB7D5] text-[#261327]"
                          : "bg-zinc-100/70 border-zinc-200 text-zinc-400"
                      }`}
                    >
                      <span className="font-sans text-xs font-bold text-[#D6336C] mt-0.5 w-6 shrink-0">
                        #{w.number}
                      </span>
                      <span className="font-serif italic">
                        {found ? w.text : "Tap a flower in the garden to bloom this wish..."}
                      </span>
                    </div>
                  );
                })}
              </div>

              {onSubmitPersonalWish && (
                <form
                  onSubmit={handleSavePersonalWish}
                  className="mt-4 pt-3 border-t border-[#FFB7D5]/60 flex flex-col gap-2"
                >
                  <label className="text-[11px] font-sans uppercase tracking-[0.16em] text-[#D6336C] font-semibold">
                    Plant Your Own 2027 Wish
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={personalWishText}
                      onChange={(e) => setPersonalWishText(e.target.value)}
                      placeholder="Write a wish you want us to share..."
                      className="flex-1 rounded-full bg-white border border-[#FFB7D5] px-4 py-2 text-xs sm:text-sm text-[#261327] focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
                    />
                    <button
                      type="submit"
                      disabled={savingWish || !personalWishText.trim()}
                      className="rounded-full bg-[#D6336C] text-white px-4 py-2 text-xs font-sans font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      {savingWish ? "..." : "Plant ♡"}
                    </button>
                  </div>
                  {wishSavedMsg && (
                    <p className="text-xs font-serif italic text-[#D6336C]">
                      {wishSavedMsg}
                    </p>
                  )}
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

"use client";

import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Plus,
  Sparkles,
  ArrowRight,
  Heart,
  Send,
  RefreshCw,
  Edit3,
} from "lucide-react";
import type { BucketListItem, BucketListSelection } from "@/types/phase3";
import { getBucketListReaction } from "@/data/bucketList.data";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

export interface BucketListChapterProps {
  items: BucketListItem[];
  selection: BucketListSelection;
  onUpdateSelection: (next: BucketListSelection) => void;
  onSubmitSelection: (
    next: BucketListSelection
  ) => Promise<{ ok: boolean; error?: string }>;
  onContinueToEnding: () => void;
}

const CATEGORY_EMOJI: Record<string, string> = {
  "Bare Minimum": "😭",
  "Princess Treatment": "🎀",
  "Green Flag": "💚",
  "Boyfriend Duties": "🫡",
  "Delulu Goals": "✨",
  "Husband Material": "🧸",
  "Desi Romance": "🍜",
  "Certified Lover Boy": "😘",
  "Relationship Survival": "😂",
  "Forever Us": "♾️",
  "Guddu's Demand": "💌",
};

export function BucketListChapter({
  items,
  selection,
  onUpdateSelection,
  onSubmitSelection,
  onContinueToEnding,
}: BucketListChapterProps) {
  const [customInput, setCustomInput] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [activeReaction, setActiveReaction] = useState<{
    id: string;
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [delivered, setDelivered] = useState(false);
  const reactionSeqRef = useRef(0);

  // Deduplicate DB items (which already include saved custom ideas) and session custom ideas
  const allItems = useMemo(() => {
    const map = new Map<string, BucketListItem>();
    for (const item of items) {
      map.set(item.id, item);
    }
    for (const custom of selection.customIdeas) {
      if (!map.has(custom.id)) {
        map.set(custom.id, custom);
      }
    }
    return Array.from(map.values());
  }, [items, selection.customIdeas]);

  const categories = useMemo(() => {
    const unique: string[] = [];
    for (const item of allItems) {
      if (item.category && !unique.includes(item.category)) {
        unique.push(item.category);
      }
    }
    return ["All", ...unique];
  }, [allItems]);

  const filteredItems = useMemo(() => {
    if (activeCategory === "All") return allItems;
    if (activeCategory === "__selected__") {
      return allItems.filter((item) => selection.selectedIds.includes(item.id));
    }
    return allItems.filter((item) => item.category === activeCategory);
  }, [activeCategory, allItems, selection.selectedIds]);

  const toggleItem = (item: BucketListItem) => {
    const exists = selection.selectedIds.includes(item.id);
    const nextIds = exists
      ? selection.selectedIds.filter((id) => id !== item.id)
      : [...selection.selectedIds, item.id];

    const nextSelection: BucketListSelection = {
      ...selection,
      selectedIds: nextIds,
    };
    onUpdateSelection(nextSelection);
    setSubmitError(null);

    if (!exists) {
      reactionSeqRef.current += 1;
      setActiveReaction({
        id: `${item.id}-${reactionSeqRef.current}`,
        text: getBucketListReaction(item),
      });
    }
  };

  const addCustomIdea = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) return;
    const newItem: BucketListItem = {
      id: `custom-${Date.now()}`,
      title: trimmed,
      category: "Guddu's Demand",
      isCustom: true,
    };
    const nextSelection: BucketListSelection = {
      selectedIds: [...selection.selectedIds, newItem.id],
      customIdeas: [...selection.customIdeas, newItem],
    };
    onUpdateSelection(nextSelection);
    setActiveReaction({
      id: `${newItem.id}-react`,
      text: "Guddu madam ki demand noted 😂❤️",
    });
    setSubmitError(null);
    setCustomInput("");
  };

  const handleSubmitDemands = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    const result = await onSubmitSelection(selection);
    setSubmitting(false);
    if (!result.ok) {
      setSubmitError(
        result.error || "Could not deliver your demands right now. Please try again."
      );
      return;
    }
    setDelivered(true);
  };

  if (delivered) {
    return (
      <motion.section
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-center px-4 sm:px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] select-none"
        aria-label="2027 Delulu Demands Delivered"
      >
        <div className="liquid-glass-light w-full max-w-md rounded-[30px] border border-[#FF699E]/45 p-6 sm:p-8 text-center shadow-[0_24px_60px_rgba(214,51,108,0.18)] space-y-5">
          <div className="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-[#FF699E] to-[#D6336C] text-white flex items-center justify-center shadow-[0_10px_28px_rgba(214,51,108,0.35)]">
            <Heart className="w-7 h-7 fill-white/40" />
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] border border-[#FFB7D5] px-3.5 py-1 text-[10px] font-sans uppercase tracking-[0.22em] text-[#D6336C] font-semibold">
            {selection.selectedIds.length} Demands Locked In 🎀
          </span>

          <h2 className="font-serif text-[clamp(1.35rem,5.2vw,1.85rem)] font-medium text-[#261327] leading-snug">
            Guddu&apos;s 2027 demands have officially been delivered to her Akash. 💌
          </h2>

          <p className="font-serif italic text-base sm:text-lg text-[#D6336C] leading-relaxed">
            Your boyfriend will try his best to complete every single one, baby. 😘
          </p>

          <div className="pt-2 flex flex-col gap-3">
            <MagneticButton
              type="button"
              onClick={onContinueToEnding}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white px-7 py-3 text-sm sm:text-base font-sans font-semibold shadow-[0_14px_34px_rgba(214,51,108,0.32)] hover:scale-[1.02] cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#FFE4EF]" />
              <span>Continue ♡</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>

            <button
              type="button"
              onClick={() => setDelivered(false)}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FFF8FB] border border-[#FFB7D5]/70 px-5 py-2.5 text-xs sm:text-sm font-sans font-medium text-[#261327]/80 hover:border-[#FF699E] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#D6336C]" />
              <span>Add or Edit Demands</span>
            </button>
          </div>
        </div>
      </motion.section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55 }}
      className="relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] select-none"
      aria-label="Akash & Guddu's 2027 Delulu Bucket List"
    >
      <header className="text-center max-w-lg shrink-0">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.24em] text-[#D6336C]/90 font-semibold">
          Delulu Demands • {selection.selectedIds.length} Selected
        </span>
        <h2 className="mt-1 font-serif text-[clamp(1.38rem,5.2vw,2.15rem)] font-medium text-[#261327] leading-tight">
          Akash &amp; Guddu&apos;s 2027 Delulu Bucket List 🎀
        </h2>
        <p className="mt-1.5 font-serif italic text-sm sm:text-base text-[#261327]/80 leading-relaxed">
          From bare minimum to princess treatment, let&apos;s see what my baby
          wants in 2027. 😭❤️
        </p>
      </header>

      <div className="my-3 w-full max-w-3xl space-y-3.5">
        {/* Live cute Hinglish reaction banner (fixed-slot height to prevent layout jump) */}
        <div className="min-h-[46px] flex items-center justify-center">
          <AnimatePresence mode="wait">
            {activeReaction ? (
              <motion.div
                key={activeReaction.id}
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className="inline-flex items-center gap-2 rounded-full bg-[#261327]/88 border border-[#FFB7D5]/60 px-4 py-2 text-xs sm:text-sm font-sans font-medium text-[#FFF8FB] shadow-md text-center"
                role="status"
                aria-live="polite"
              >
                <span>{activeReaction.text}</span>
              </motion.div>
            ) : (
              <motion.p
                key="hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-xs font-sans text-[#D6336C]/80 text-center"
              >
                Tap every demand you want Akash to fulfil in 2027 ✨
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Mobile-friendly horizontal category chips */}
        <div
          className="w-full overflow-x-auto pb-1 -mx-1 px-1 flex items-center gap-2 no-scrollbar"
          role="tablist"
          aria-label="Filter demands by category"
        >
          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat)}
                className={`min-h-[40px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-sans font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[#D6336C] text-white border-[#D6336C] shadow-[0_6px_16px_rgba(214,51,108,0.25)]"
                    : "liquid-glass-light text-[#261327]/85 border-white/75 hover:border-[#FFB7D5]"
                }`}
              >
                {cat === "All"
                  ? `All (${allItems.length})`
                  : `${CATEGORY_EMOJI[cat] ?? "💗"} ${cat}`}
              </button>
            );
          })}
          {selection.selectedIds.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === "__selected__"}
              onClick={() => setActiveCategory("__selected__")}
              className={`min-h-[40px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-sans font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                activeCategory === "__selected__"
                  ? "bg-[#D6336C] text-white border-[#D6336C]"
                  : "liquid-glass-light text-[#D6336C] border-[#FFB7D5]"
              }`}
            >
              ✅ Picked ({selection.selectedIds.length})
            </button>
          )}
        </div>

        {/* Activity Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filteredItems.map((item) => {
            const selected = selection.selectedIds.includes(item.id);
            const emoji = CATEGORY_EMOJI[item.category] ?? "💗";
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item)}
                aria-pressed={selected}
                className={`min-h-[56px] rounded-2xl px-4 py-3 text-left transition-all cursor-pointer flex items-center justify-between gap-3 border ${
                  selected
                    ? "bg-[#FF699E]/22 border-[#D6336C] shadow-[0_8px_22px_rgba(255,105,158,0.22)]"
                    : "liquid-glass-light border-white/75 hover:border-[#FFB7D5]"
                }`}
              >
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-[#D6336C] font-semibold block">
                    {emoji} {item.category}
                  </span>
                  <span className="font-serif text-[15px] sm:text-base text-[#261327] leading-snug block mt-0.5">
                    {item.title}
                  </span>
                </div>

                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                    selected
                      ? "bg-[#D6336C] text-white"
                      : "bg-[#FFF8FB]/80 border border-[#FFB7D5] text-transparent"
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Add Custom Demand Form */}
        <form
          onSubmit={addCustomIdea}
          className="liquid-glass-light rounded-full p-1.5 pl-4 flex items-center gap-2 max-w-lg mx-auto border border-[#FFB7D5]/70"
        >
          <Heart className="w-4 h-4 text-[#FF699E] shrink-0" />
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Add your own demand, baby 🎀"
            aria-label="Add your own demand, baby"
            className="flex-1 bg-transparent text-base text-[#261327] placeholder:text-[#261327]/50 focus:outline-none min-w-0"
          />
          <button
            type="submit"
            disabled={!customInput.trim()}
            className="min-h-[44px] inline-flex items-center gap-1 rounded-full bg-[#D6336C] text-white px-4 py-2 text-xs sm:text-sm font-sans font-semibold hover:bg-[#b82558] disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>
      </div>

      {/* Bottom Submission & Chapter Actions */}
      <div className="w-full max-w-md flex flex-col items-center gap-2.5 pt-1 shrink-0">
        {submitError && (
          <div
            className="w-full rounded-2xl bg-[#FFF8FB]/95 border border-[#D6336C]/45 px-4 py-2.5 text-center space-y-1.5"
            role="alert"
          >
            <p className="text-xs font-sans text-[#D6336C]">{submitError}</p>
            <button
              type="button"
              onClick={() => void handleSubmitDemands()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#D6336C] underline cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry Delivery</span>
            </button>
          </div>
        )}

        <MagneticButton
          type="button"
          disabled={submitting}
          onClick={() => void handleSubmitDemands()}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white px-7 py-3 text-sm sm:text-base font-sans font-semibold shadow-[0_12px_30px_rgba(214,51,108,0.28)] hover:scale-[1.02] disabled:opacity-60 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>
            {submitting
              ? "Delivering to Akash..."
              : `Send My 2027 Demands (${selection.selectedIds.length}) 💌`}
          </span>
        </MagneticButton>

        <button
          type="button"
          onClick={onContinueToEnding}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-sans font-medium text-[#D6336C] hover:underline cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#E8C5A0]" />
          <span>Continue to Surprise →</span>
        </button>
      </div>
    </motion.section>
  );
}

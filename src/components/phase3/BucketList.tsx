"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Check, Plus, Sparkles, ArrowRight, Heart } from "lucide-react";
import type { BucketListItem, BucketListSelection } from "@/types/phase3";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

export interface BucketListChapterProps {
  items: BucketListItem[];
  selection: BucketListSelection;
  onUpdateSelection: (next: BucketListSelection) => void;
  onContinueToEnding: () => void;
}

export function BucketListChapter({
  items,
  selection,
  onUpdateSelection,
  onContinueToEnding,
}: BucketListChapterProps) {
  const [customInput, setCustomInput] = useState("");

  const allItems = [...items, ...selection.customIdeas];

  const toggleItem = (id: string) => {
    const exists = selection.selectedIds.includes(id);
    const nextIds = exists
      ? selection.selectedIds.filter((item) => item !== id)
      : [...selection.selectedIds, id];
    onUpdateSelection({
      ...selection,
      selectedIds: nextIds,
    });
  };

  const addCustomIdea = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) return;
    const newItem: BucketListItem = {
      id: `custom-${Date.now()}`,
      title: trimmed,
      category: "Your Dream",
      isCustom: true,
    };
    onUpdateSelection({
      selectedIds: [...selection.selectedIds, newItem.id],
      customIdeas: [...selection.customIdeas, newItem],
    });
    setCustomInput("");
  };

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55 }}
      className="relative z-20 min-h-dvh w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-16 pb-8 safe-inset-padding select-none"
      aria-label="Akash & Guddu's 2027 Dreams"
    >
      <header className="text-center max-w-lg">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#D6336C]/85 font-semibold">
          Shared Dreams • {selection.selectedIds.length} Selected
        </span>
        <h2 className="mt-1 font-serif text-2xl sm:text-4xl font-medium text-[#261327]">
          Akash &amp; Guddu&apos;s 2027 Dreams
        </h2>
        <p className="mt-1 font-sans text-xs sm:text-sm text-[#261327]/70">
          Tap your favourite adventures and add any dreams of your own
        </p>
      </header>

      <div className="my-4 w-full max-w-3xl space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {allItems.map((item) => {
            const selected = selection.selectedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                aria-pressed={selected}
                className={`rounded-2xl px-4 py-3 text-left transition-all cursor-pointer flex items-center justify-between gap-3 border ${
                  selected
                    ? "bg-[#FF699E]/20 border-[#D6336C] shadow-[0_0_18px_rgba(255,105,158,0.22)]"
                    : "liquid-glass-light border-white/70 hover:border-[#FFB7D5]"
                }`}
              >
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-[#D6336C] font-semibold block">
                    {item.category}
                  </span>
                  <span className="font-serif text-sm sm:text-base text-[#261327]">
                    {item.title}
                  </span>
                </div>

                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                    selected
                      ? "bg-[#D6336C] text-white"
                      : "bg-[#FFF8FB]/75 border border-[#FFB7D5] text-transparent"
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Add Custom Dream Form */}
        <form
          onSubmit={addCustomIdea}
          className="liquid-glass-light rounded-full p-1.5 pl-4 flex items-center gap-2 max-w-lg mx-auto"
        >
          <Heart className="w-4 h-4 text-[#FF699E] shrink-0" />
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Add your own 2027 dream..."
            aria-label="Add a custom 2027 dream"
            className="flex-1 bg-transparent text-xs sm:text-sm text-[#261327] placeholder:text-[#261327]/45 focus:outline-none min-w-0"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-full bg-[#D6336C] text-white px-4 py-2 text-xs font-sans font-semibold hover:bg-[#b82558] cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>
      </div>

      <MagneticButton
        type="button"
        onClick={onContinueToEnding}
        className="liquid-glass-light inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-sans font-semibold text-[#D6336C] shadow-xl hover:scale-[1.03] cursor-pointer"
      >
        <Sparkles className="w-4 h-4 text-[#E8C5A0]" />
        <span>Continue ♡</span>
        <ArrowRight className="w-4 h-4" />
      </MagneticButton>
    </motion.section>
  );
}

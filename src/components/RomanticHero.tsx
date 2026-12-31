"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, AnimatePresence } from "framer-motion";
import { Heart } from "lucide-react";
import { UNIVERSE_CONFIG } from "@/config/universe.config";
import { GlassHeartFallback } from "@/components/GlassHeart";
import type { PointerOffset } from "@/types/universe";

gsap.registerPlugin(ScrollTrigger);

export interface RomanticHeroProps {
  pointer: PointerOffset;
  webglSupported: boolean;
  reducedMotion: boolean;
  girlfriendName?: string;
  authorName?: string;
  heading?: string;
  subtitle?: string;
  quotes?: readonly string[];
  onExploreStory: () => void;
}

export function RomanticHero({
  pointer,
  webglSupported,
  reducedMotion,
  girlfriendName = UNIVERSE_CONFIG.partner.girlfriendName,
  authorName = UNIVERSE_CONFIG.partner.authorName,
  heading = UNIVERSE_CONFIG.hero.heading,
  subtitle = UNIVERSE_CONFIG.hero.subtitle,
  quotes = UNIVERSE_CONFIG.hero.romanticQuotes,
  onExploreStory,
}: RomanticHeroProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [quoteIdx, setQuoteIdx] = useState(0);

  useEffect(() => {
    if (!containerRef.current || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-hero-stagger]", {
        y: 22,
        opacity: 0,
        duration: 0.95,
        stagger: 0.14,
        ease: "power3.out",
        clearProps: "transform",
      });
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  useEffect(() => {
    if (quotes.length <= 1) return;
    const id = window.setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % quotes.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [quotes.length]);

  const parallaxStyle = reducedMotion
    ? undefined
    : {
        transform: `translate3d(${pointer.x * -10}px, ${pointer.y * -8}px, 0)`,
      };

  return (
    <motion.section
      ref={containerRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] select-none"
      aria-label="Our Universe 2027"
    >
      {/* Subtle top signature */}
      <div data-hero-stagger className="pt-1 text-center shrink-0">
        <p className="font-sans text-[11px] sm:text-xs uppercase tracking-[0.24em] text-[#D6336C]/85 font-semibold">
          For {girlfriendName} • By {authorName}
        </p>
      </div>

      {/* Center spacer reserving dedicated viewport region for the 3D liquid-glass heart */}
      <div
        className="flex-1 flex flex-col items-center justify-between w-full max-w-2xl text-center transition-transform duration-300 ease-out"
        style={parallaxStyle}
      >
        <div className="flex-1 min-h-[150px] sm:min-h-[210px] w-full flex items-center justify-center">
          {!webglSupported && <GlassHeartFallback size={140} />}
        </div>

        <div className="flex flex-col items-center px-2">
          <h1
            data-hero-stagger
            className="font-serif text-[clamp(2rem,8.5vw,4.25rem)] font-medium tracking-tight text-[#261327] drop-shadow-[0_4px_24px_rgba(255,248,251,0.95)] leading-tight"
          >
            {heading}
          </h1>

          <div
            data-hero-stagger
            className="mt-0.5 sm:mt-1.5 font-script text-[clamp(2.25rem,8vw,3.75rem)] text-[#D6336C] text-glow-gold leading-none"
          >
            {UNIVERSE_CONFIG.hero.year}
          </div>

          <p
            data-hero-stagger
            className="mt-3 sm:mt-4 font-serif italic text-[clamp(1rem,4vw,1.45rem)] text-[#261327]/90 leading-relaxed whitespace-pre-line max-w-lg"
          >
            {subtitle}
          </p>

          {/* Animated liquid-glass CTA */}
          <div data-hero-stagger className="mt-5 sm:mt-7">
            <button
              type="button"
              onClick={onExploreStory}
              className="group relative liquid-glass-light min-h-[46px] inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm sm:text-base font-sans font-semibold text-[#D6336C] shadow-[0_16px_42px_rgba(214,51,108,0.24)] hover:shadow-[0_20px_52px_rgba(214,51,108,0.34)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 cursor-pointer overflow-hidden"
            >
              <span
                className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                aria-hidden="true"
              />
              <Heart className="w-4 h-4 fill-[#FF699E]/30 text-[#D6336C] transition-transform duration-300 group-hover:scale-110" />
              <span className="relative">{UNIVERSE_CONFIG.hero.ctaLabel}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Subtle rotating romantic whisper at bottom */}
      <div
        data-hero-stagger
        className="mt-4 min-h-[44px] flex items-center justify-center text-center max-w-md px-2 shrink-0"
      >
        <AnimatePresence mode="wait">
          <motion.p
            key={quoteIdx}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.55 }}
            className="font-sans text-xs sm:text-sm text-[#261327]/75 tracking-wide leading-snug"
          >
            “{quotes[quoteIdx % quotes.length] ?? UNIVERSE_CONFIG.hero.romanticQuotes[0]}”
          </motion.p>
        </AnimatePresence>
      </div>
    </motion.section>
  );
}

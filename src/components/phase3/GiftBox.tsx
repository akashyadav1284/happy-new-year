"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Gift,
  Heart,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  RotateCcw,
  ArrowRight,
  CalendarHeart,
} from "lucide-react";
import { GlassHeartFallback } from "@/components/GlassHeart";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

export interface GiftBoxOverlayProps {
  isOpen: boolean;
  webglSupported: boolean;
  biggestSurpriseActive: boolean;
  onBiggestSurpriseChange: (active: boolean) => void;
  onPullRibbon: () => void;
  onReplayGift: () => void;
  onContinueToDreams: () => void;
}

type GiftKey = "g" | "u1" | "d1" | "d2" | "u2";

interface MagicalGift {
  key: GiftKey;
  letter: string;
  code: string;
  title: string;
  emoji: string;
}

const GUDDU_GIFTS: MagicalGift[] = [
  {
    key: "g",
    letter: "G",
    code: "G — GOODNIGHT KISSES 💋",
    title: "Goodnight Kisses",
    emoji: "💋",
  },
  {
    key: "u1",
    letter: "U",
    code: "U — UNLIMITED HUGS 🧸",
    title: "Unlimited Hugs",
    emoji: "🧸",
  },
  {
    key: "d1",
    letter: "D",
    code: "D — DREAM DATE 🌙",
    title: "Dream Date",
    emoji: "🌙",
  },
  {
    key: "d2",
    letter: "D",
    code: "D — DIL KI BAAT 💌",
    title: "Dil Ki Baat",
    emoji: "💌",
  },
  {
    key: "u2",
    letter: "U",
    code: "U — US FOREVER 💍",
    title: "Us Forever",
    emoji: "💍",
  },
];

const KISS_EMOJIS = ["😘", "💋", "🥰", "❤️", "💗"];
const BIGGEST_SEQUENCE = ["I", "LOVE", "YOU", "GUDDUUUUUU!"];

interface FlyingEmoji {
  id: number;
  emoji: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  scale: number;
}

export function GiftBoxOverlay({
  isOpen,
  webglSupported,
  biggestSurpriseActive,
  onBiggestSurpriseChange,
  onPullRibbon,
  onReplayGift,
  onContinueToDreams,
}: GiftBoxOverlayProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [openedKeys, setOpenedKeys] = useState<GiftKey[]>(["g"]);
  const [kissBursts, setKissBursts] = useState<FlyingEmoji[]>([]);
  const [virtualHugOpen, setVirtualHugOpen] = useState(false);
  const [seqWordIdx, setSeqWordIdx] = useState(0);
  const [seqDone, setSeqDone] = useState(false);

  const emojiIdRef = useRef(1);
  const swipeStartXRef = useRef<number | null>(null);

  const currentGift = GUDDU_GIFTS[activeIdx] ?? GUDDU_GIFTS[0];

  const selectGiftIndex = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(GUDDU_GIFTS.length - 1, idx));
    setActiveIdx(clamped);
    const key = GUDDU_GIFTS[clamped].key;
    setOpenedKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
  }, []);

  const spawnKissExplosion = useCallback((count = 16) => {
    const base = emojiIdRef.current;
    emojiIdRef.current += count;
    const spawned: FlyingEmoji[] = Array.from({ length: count }, (_, i) => ({
      id: base + i,
      emoji: KISS_EMOJIS[i % KISS_EMOJIS.length],
      x: 15 + ((i * 29) % 70),
      y: 42 + ((i * 19) % 35),
      dx: ((i % 7) - 3) * 38,
      dy: -110 - (i % 5) * 35,
      scale: 0.9 + (i % 3) * 0.35,
    }));
    setKissBursts((prev) => [...prev.slice(-45), ...spawned]);
    window.setTimeout(() => {
      setKissBursts((prev) =>
        prev.filter((item) => item.id < base || item.id >= base + count)
      );
    }, 1500);
  }, []);

  // When all 5 G-U-D-D-U gifts have been opened, allow immediate Biggest Surprise or auto-show cue
  const allFiveOpened = openedKeys.length >= GUDDU_GIFTS.length;

  // Sequential "I -> LOVE -> YOU -> GUDDUUUUUU!" reveal inside Biggest Surprise
  useEffect(() => {
    if (!biggestSurpriseActive) return;
    const r0 = requestAnimationFrame(() => {
      setSeqWordIdx(0);
      setSeqDone(false);
      spawnKissExplosion(26);
    });

    const timers = [
      window.setTimeout(() => setSeqWordIdx(1), 850),
      window.setTimeout(() => setSeqWordIdx(2), 1700),
      window.setTimeout(() => setSeqWordIdx(3), 2550),
      window.setTimeout(() => {
        setSeqDone(true);
        spawnKissExplosion(32);
      }, 3450),
    ];

    return () => {
      cancelAnimationFrame(r0);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [biggestSurpriseActive, spawnKissExplosion]);

  const handleOpenBox = () => {
    onPullRibbon();
    spawnKissExplosion(18);
    setOpenedKeys(["g"]);
    setActiveIdx(0);
  };

  const handleTriggerBiggest = () => {
    onBiggestSurpriseChange(true);
  };

  const handleFullReplay = () => {
    onBiggestSurpriseChange(false);
    setOpenedKeys(["g"]);
    setActiveIdx(0);
    onReplayGift();
  };

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      onTouchStart={(e) => {
        if (!isOpen || biggestSurpriseActive || e.touches.length !== 1) return;
        swipeStartXRef.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const sx = swipeStartXRef.current;
        swipeStartXRef.current = null;
        if (sx === null || e.changedTouches.length === 0) return;
        const dx = e.changedTouches[0].clientX - sx;
        if (Math.abs(dx) > 54) {
          if (dx < 0) selectGiftIndex(activeIdx + 1);
          else selectGiftIndex(activeIdx - 1);
        }
      }}
      className="pointer-events-none relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] select-none"
      aria-label="A Little Surprise For My Guddu"
    >
      {/* Floating Kiss & Heart Explosions */}
      <div
        className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
        aria-hidden="true"
      >
        <AnimatePresence>
          {kissBursts.map((b) => (
            <motion.span
              key={b.id}
              initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
              animate={{
                opacity: 0,
                scale: b.scale * 1.4,
                x: b.dx,
                y: b.dy,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.35, ease: "easeOut" }}
              style={{
                position: "fixed",
                left: `${b.x}vw`,
                top: `${b.y}vh`,
              }}
              className="text-2xl sm:text-3xl select-none"
            >
              {b.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      {/* Fullscreen Animated Virtual Hug Overlay */}
      <AnimatePresence>
        {virtualHugOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setVirtualHugOpen(false)}
            className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center p-6 bg-[#261327]/75 backdrop-blur-xl text-center"
            role="dialog"
            aria-modal="true"
            aria-label="Virtual Hug From Akash"
          >
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: [0.95, 1.06, 0.98, 1.04, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="w-40 h-40 rounded-full bg-gradient-to-br from-[#FF699E]/40 to-[#E8C5A0]/30 border-2 border-[#FFB7D5] flex items-center justify-center shadow-[0_0_70px_rgba(255,105,158,0.65)]"
            >
              <span className="text-6xl">🧸🫂🧸</span>
            </motion.div>
            <h3 className="mt-6 font-serif text-2xl sm:text-3xl text-[#FFF8FB] text-glow-rose">
              Tightest Virtual Hug For My Guddu 🫂❤️
            </h3>
            <p className="mt-2 font-serif italic text-base text-[#FFE4EF]/90 max-w-sm">
              Closing my eyes and holding you tight right here in Akash&apos;s arms, baby.
            </p>
            <button
              type="button"
              onClick={() => setVirtualHugOpen(false)}
              className="mt-7 min-h-[44px] rounded-full bg-[#FF699E] text-white px-7 py-2.5 text-sm font-sans font-semibold shadow-lg cursor-pointer"
            >
              Warm &amp; Loved ♡
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header — dedicated region above 3D gift */}
      <header className="mobile-portrait-shell text-center pointer-events-auto shrink-0">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#D6336C]/85 font-semibold">
          {biggestSurpriseActive
            ? "Akash ❤️ Guddu • The Biggest Surprise"
            : "For Guddu • Special Surprise"}
        </span>
        <h2 className="mt-1 font-serif text-[clamp(1.4rem,5.2vw,2rem)] font-medium text-[#261327] leading-tight">
          A Little Surprise For My Guddu 🎀
        </h2>
        <p className="mt-1 font-serif italic text-xs sm:text-sm text-[#D6336C]">
          Baby, I have hidden something special inside.
        </p>
      </header>

      {/* Dedicated Flexible Center Region for 3D Luxury Gift Box or 2D Fallback */}
      <div
        className={`flex-1 w-full flex items-center justify-center ${
          isOpen ? "min-h-[115px] sm:min-h-[145px]" : "min-h-[175px] sm:min-h-[220px]"
        }`}
      >
        {!webglSupported && !isOpen && (
          <div className="pointer-events-auto">
            <button
              type="button"
              onClick={handleOpenBox}
              className="w-36 h-36 sm:w-40 sm:h-40 rounded-3xl bg-gradient-to-br from-[#FFB7D5] to-[#FF699E] border-2 border-[#E8C5A0] shadow-2xl flex flex-col items-center justify-center gap-1.5 text-white cursor-pointer"
            >
              <Gift className="w-11 h-11" />
              <span className="font-script text-2xl">For Guddu</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Interactive Card Area — Strictly Below 3D Stage */}
      <div className="mobile-portrait-shell pointer-events-auto flex flex-col items-center gap-3 w-full shrink-0">
        {!isOpen ? (
          <div className="flex flex-col items-center gap-3 w-full pt-2">
            <MagneticButton
              type="button"
              onClick={handleOpenBox}
              className="min-h-[48px] rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white px-8 py-3.5 text-sm sm:text-base font-sans font-semibold shadow-[0_18px_48px_rgba(214,51,108,0.34)] hover:scale-[1.03] active:scale-95 cursor-pointer inline-flex items-center gap-2"
            >
              <span>Open Your Gift, Baby 💝</span>
            </MagneticButton>
          </div>
        ) : !biggestSurpriseActive ? (
          <>
            {/* G - U - D - D - U Illuminated Letter Tabs */}
            <div
              className="flex items-center justify-center gap-2"
              role="tablist"
              aria-label="Five Magical Gifts GUDDU"
            >
              {GUDDU_GIFTS.map((gift, idx) => {
                const isActive = idx === activeIdx;
                const isUnlocked = openedKeys.includes(gift.key);
                return (
                  <button
                    key={gift.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectGiftIndex(idx)}
                    className={`min-h-[44px] min-w-[44px] rounded-2xl font-serif text-lg font-bold transition-all cursor-pointer flex items-center justify-center border ${
                      isActive
                        ? "bg-gradient-to-br from-[#FF699E] to-[#D6336C] text-white border-[#E8C5A0] scale-110 shadow-lg"
                        : isUnlocked
                        ? "bg-[#FFF8FB]/90 text-[#D6336C] border-[#FFB7D5]"
                        : "bg-[#FFF8FB]/55 text-[#261327]/50 border-white/70"
                    }`}
                  >
                    {gift.letter}
                  </button>
                );
              })}
            </div>

            {/* Active Gift Single Card (Clean, Portrait-Optimized, Swipeable) */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentGift.key}
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.97 }}
                transition={{ duration: 0.35 }}
                className="w-full rounded-[28px] bg-[#FFF8FB]/94 backdrop-blur-xl border-2 border-[#E8C5A0]/70 p-5 sm:p-6 text-center text-[#261327] shadow-2xl space-y-3"
              >
                <p className="text-[11px] font-sans uppercase tracking-[0.2em] text-[#D6336C] font-bold">
                  {currentGift.code}
                </p>

                {/* G — GOODNIGHT KISSES */}
                {currentGift.key === "g" && (
                  <>
                    <div className="flex items-center justify-center gap-2 text-2xl py-1">
                      <span className="animate-bounce">😘</span>
                      <Heart className="w-10 h-10 text-[#FF699E] fill-[#FF699E] animate-pulse" />
                      <span className="animate-bounce">💋</span>
                    </div>
                    <p className="font-serif text-sm sm:text-base leading-relaxed text-[#261327]/90">
                      Guddu baby, ye saari kisses sirf tumhare liye!
                      <br />
                      Ek forehead pe, ek left cheek pe, ek right cheek pe
                      <br />
                      aur baaki saari tumhari marzi. 😘😘😘
                    </p>
                    <button
                      type="button"
                      onClick={() => spawnKissExplosion(18)}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#FF699E] text-white px-5 py-2 text-xs sm:text-sm font-sans font-semibold shadow-md hover:bg-[#D6336C] active:scale-95 cursor-pointer"
                    >
                      <span>Give me more kisses 💋</span>
                    </button>
                  </>
                )}

                {/* U — UNLIMITED HUGS */}
                {currentGift.key === "u1" && (
                  <>
                    <motion.div
                      animate={{ scale: [1, 1.07, 1] }}
                      transition={{ duration: 2.2, repeat: Infinity }}
                      className="text-4xl py-1"
                    >
                      🧸🫂🧸
                    </motion.div>
                    <p className="font-serif text-sm sm:text-base leading-relaxed text-[#261327]/90">
                      Baby, whenever you feel tired, sad or lonely,
                      just remember that Akash&apos;s arms will always
                      be your favourite place to rest. 🫂❤️
                    </p>
                    <button
                      type="button"
                      onClick={() => setVirtualHugOpen(true)}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs sm:text-sm font-sans font-semibold shadow-md hover:bg-[#b82558] active:scale-95 cursor-pointer"
                    >
                      <span>Hug Me Baby 🫂</span>
                    </button>
                  </>
                )}

                {/* D — DREAM DATE */}
                {currentGift.key === "d1" && (
                  <div className="rounded-2xl bg-gradient-to-br from-[#FFF8FB] via-[#FFE4EF] to-[#FFF8FB] border-2 border-dashed border-[#E8C5A0] p-4 space-y-2 relative overflow-hidden">
                    <div className="flex items-center justify-center gap-1.5 text-[#B8844A] text-xs font-sans font-bold uppercase tracking-[0.18em]">
                      <CalendarHeart className="w-4 h-4 text-[#D6336C]" />
                      <span>Golden Date Pass • 2027</span>
                      <Sparkles className="w-4 h-4 text-[#E8C5A0]" />
                    </div>
                    <p className="font-script text-2xl sm:text-3xl text-[#D6336C]">
                      Reserved exclusively for Akash &amp; Guddu.
                    </p>
                    <p className="font-serif italic text-xs sm:text-sm text-[#261327]/85 leading-relaxed">
                      One beautiful evening, your favourite food,
                      a long drive, endless conversations and just us. 🌙✨
                    </p>
                  </div>
                )}

                {/* D — DIL KI BAAT */}
                {currentGift.key === "d2" && (
                  <div className="rounded-2xl bg-[#FFE4EF]/55 border border-[#E8C5A0]/70 p-4 text-left space-y-2.5">
                    <p className="font-serif text-xs sm:text-sm leading-relaxed text-[#261327]/90">
                      Pata hai Guddu, meri life ki sabse pyari feeling
                      kya hai? Tumse baat karna, tumhe pareshan karna,
                      tumhe manana aur phir tumhari woh cute si smile
                      dekhna.
                    </p>
                    <p className="font-serif font-medium text-sm text-[#D6336C]">
                      I love you sooooo much, meri baby! 😭❤️😘
                    </p>
                    <motion.p
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.9, delay: 0.2 }}
                      className="font-script text-2xl text-[#D6336C] text-right"
                    >
                      Forever yours, Akash ♡
                    </motion.p>
                  </div>
                )}

                {/* U — US FOREVER */}
                {currentGift.key === "u2" && (
                  <>
                    <div className="flex flex-col items-center py-1">
                      <span className="text-3xl">💍♾️💍</span>
                      <p className="mt-1 font-script text-2xl sm:text-3xl text-[#D6336C]">
                        Akash ❤️ Guddu
                      </p>
                    </div>
                    <p className="font-serif italic text-xs sm:text-sm text-[#261327]/85">
                      Different years, different memories,
                      but always the same favourite person.
                    </p>
                    <p className="font-sans text-xs font-medium text-[#261327]/80">
                      2027, 2028, 2029 and every year after that,
                      I hope it&apos;s always you and me, baby.
                    </p>
                  </>
                )}

                {/* Prev / Next Controls inside Card */}
                <div className="pt-2 flex items-center justify-between gap-2 border-t border-[#FFE4EF]">
                  <button
                    type="button"
                    disabled={activeIdx === 0}
                    onClick={() => selectGiftIndex(activeIdx - 1)}
                    aria-label="Previous gift"
                    className="min-h-[44px] min-w-[44px] rounded-full bg-[#FFE4EF] text-[#D6336C] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <span className="text-[11px] font-sans text-[#261327]/65">
                    Gift {activeIdx + 1} of {GUDDU_GIFTS.length} • Swipe
                  </span>

                  <button
                    type="button"
                    disabled={activeIdx === GUDDU_GIFTS.length - 1}
                    onClick={() => selectGiftIndex(activeIdx + 1)}
                    aria-label="Next gift"
                    className="min-h-[44px] min-w-[44px] rounded-full bg-[#FFE4EF] text-[#D6336C] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Reveal The Biggest Surprise once all 5 G-U-D-D-U letters opened */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
              {allFiveOpened ? (
                <MagneticButton
                  type="button"
                  onClick={handleTriggerBiggest}
                  className="min-h-[46px] rounded-full bg-gradient-to-r from-[#FF699E] via-[#D6336C] to-[#E8C5A0] text-white px-7 py-3 text-sm font-sans font-semibold shadow-xl hover:scale-[1.03] cursor-pointer inline-flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Open The Biggest Surprise ✨</span>
                </MagneticButton>
              ) : (
                <p className="text-xs font-sans text-[#D6336C] font-medium bg-[#FFF8FB]/75 rounded-full px-4 py-1.5">
                  Open all 5 G-U-D-D-U gifts ({openedKeys.length}/5 opened) to unlock the big surprise ✨
                </p>
              )}
            </div>
          </>
        ) : (
          /* THE BIGGEST SURPRISE CELEBRATION */
          <div className="w-full space-y-4">
            {!webglSupported && <GlassHeartFallback size={120} />}

            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full rounded-[30px] bg-[#261327]/85 backdrop-blur-2xl border-2 border-[#E8C5A0]/80 p-6 sm:p-8 text-center text-[#FFF8FB] shadow-[0_24px_80px_rgba(214,51,108,0.45)] space-y-4"
            >
              {/* Glowing G U D D U Letters */}
              <div className="flex items-center justify-center gap-2.5 font-serif text-2xl sm:text-3xl font-bold text-[#E8C5A0]">
                {["G", "U", "D", "D", "U"].map((l, i) => (
                  <motion.span
                    key={`${l}-${i}`}
                    animate={{ y: [0, -5, 0], scale: [1, 1.12, 1] }}
                    transition={{
                      duration: 1.8,
                      delay: i * 0.14,
                      repeat: Infinity,
                    }}
                    className="inline-flex w-9 h-9 rounded-full bg-[#FF699E]/25 border border-[#FFB7D5]/60 items-center justify-center"
                  >
                    {l}
                  </motion.span>
                ))}
              </div>

              {/* Sequential "I -> LOVE -> YOU -> GUDDUUUUUU!" */}
              <AnimatePresence mode="wait">
                {!seqDone ? (
                  <motion.h3
                    key={seqWordIdx}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.15 }}
                    transition={{ duration: 0.45 }}
                    className="font-serif text-4xl sm:text-5xl font-bold text-[#FFB7D5] text-glow-rose py-3"
                  >
                    {BIGGEST_SEQUENCE[seqWordIdx]}
                  </motion.h3>
                ) : (
                  <motion.div
                    key="final-reveal"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                  >
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#FFB7D5] leading-snug">
                      I LOVE YOU SO MUCH MERI BABYYYY 😭❤️😘💋
                    </h3>
                    <div className="flex items-center justify-center gap-2 text-[#E8C5A0] font-script text-3xl sm:text-4xl">
                      <span>Akash ❤️ Guddu</span>
                      <span className="font-serif text-2xl">∞</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Unlimited Kisses & Hugs Buttons */}
              <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => spawnKissExplosion(22)}
                  className="min-h-[44px] rounded-full bg-[#FF699E] text-white px-5 py-2.5 text-xs sm:text-sm font-sans font-semibold shadow-lg hover:bg-[#D6336C] active:scale-95 cursor-pointer"
                >
                  More Kisses Please 😘
                </button>
                <button
                  type="button"
                  onClick={() => setVirtualHugOpen(true)}
                  className="min-h-[44px] rounded-full bg-[#FFF8FB] text-[#D6336C] px-5 py-2.5 text-xs sm:text-sm font-sans font-semibold shadow-lg hover:scale-[1.03] active:scale-95 cursor-pointer"
                >
                  One More Hug 🫂
                </button>
              </div>
            </motion.div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleFullReplay}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#FFF8FB]/85 text-[#D6336C] px-4 py-2 text-xs font-sans font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay Gifts</span>
              </button>

              <MagneticButton
                type="button"
                onClick={onContinueToDreams}
                className="min-h-[44px] liquid-glass-light inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-sans font-semibold text-[#D6336C] shadow-lg cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Our 2027 Dreams ♡</span>
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
            </div>
          </div>
        )}
      </div>
    </motion.section>
  );
}

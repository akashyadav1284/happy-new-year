"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Gift, ArrowRight, Eye } from "lucide-react";
import type { ScratchReward } from "@/types/phase3";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

interface ScratchCardItemProps {
  reward: ScratchReward;
  isRevealed: boolean;
  onReveal: (id: string) => void;
}

function ScratchCardItem({
  reward,
  isRevealed,
  onReveal,
}: ScratchCardItemProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scratchingRef = useRef(false);
  const revealedRef = useRef(isRevealed);
  const [sparklePos, setSparklePos] = useState<{ x: number; y: number } | null>(
    null
  );

  useEffect(() => {
    revealedRef.current = isRevealed;
  }, [isRevealed]);

  // Paint rose-gold metallic foil layer on canvas mount
  useEffect(() => {
    if (isRevealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 300;
    const h = 156;
    canvas.width = w;
    canvas.height = h;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#E8C5A0");
    grad.addColorStop(0.32, "#F5DFC6");
    grad.addColorStop(0.65, "#E0A59B");
    grad.addColorStop(1, "#D89BB0");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle metallic shimmer lines
    ctx.strokeStyle = "rgba(255, 248, 251, 0.25)";
    ctx.lineWidth = 1;
    for (let i = -h; i < w + h; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h * 0.6, h);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(38, 19, 39, 0.55)";
    ctx.font = "italic 18px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("Scratch with love ♡", w / 2, h / 2 + 6);
  }, [isRevealed]);

  const checkRevealProgress = useCallback(() => {
    if (revealedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    let cleared = 0;
    let sampled = 0;
    // Sample every 16th pixel for fast 60fps check
    for (let i = 3; i < data.length; i += 64) {
      sampled += 1;
      if (data[i] < 60) cleared += 1;
    }
    if (sampled > 0 && cleared / sampled >= 0.6) {
      revealedRef.current = true;
      onReveal(reward.id);
    }
  }, [onReveal, reward.id]);

  const scratchAt = useCallback(
    (clientX: number, clientY: number) => {
      if (revealedRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
      const y = ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;

      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();

      setSparklePos({
        x: clientX - rect.left,
        y: clientY - rect.top,
      });
    },
    []
  );

  return (
    <div className="relative rounded-3xl liquid-glass-light p-4 shadow-xl overflow-hidden flex flex-col justify-between min-h-[168px]">
      {/* Underlying Revealed Reward */}
      <div className="flex flex-col items-center justify-center text-center py-2 px-2 my-auto">
        <span className="text-2xl">{reward.emoji}</span>
        <h3 className="mt-1.5 font-serif text-base sm:text-lg font-medium text-[#261327]">
          {reward.title}
        </h3>
        <p className="mt-1 font-sans text-xs text-[#261327]/75">
          {reward.subtitle}
        </p>
      </div>

      {/* Rose-Gold Foil Scratch Canvas */}
      {!isRevealed && (
        <div className="absolute inset-0">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              scratchingRef.current = true;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!scratchingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              scratchingRef.current = false;
              setSparklePos(null);
              checkRevealProgress();
            }}
            onPointerLeave={() => {
              if (scratchingRef.current) {
                scratchingRef.current = false;
                setSparklePos(null);
                checkRevealProgress();
              }
            }}
            className="w-full h-full block touch-none cursor-crosshair"
            aria-label={`Scratch card ${reward.order}`}
          />

          {sparklePos && (
            <span
              className="pointer-events-none absolute w-4 h-4 rounded-full bg-[#FFF8FB] shadow-[0_0_12px_#E8C5A0]"
              style={{ left: sparklePos.x - 8, top: sparklePos.y - 8 }}
              aria-hidden="true"
            />
          )}

          {/* Accessible fallback reveal button */}
          <button
            type="button"
            onClick={() => onReveal(reward.id)}
            aria-label={`Reveal reward ${reward.order}`}
            className="absolute bottom-2 right-2 rounded-full bg-[#FFF8FB]/75 hover:bg-white px-2.5 py-1 text-[10px] font-sans font-semibold text-[#D6336C] inline-flex items-center gap-1 cursor-pointer shadow-sm"
          >
            <Eye className="w-3 h-3" />
            <span>Reveal</span>
          </button>
        </div>
      )}

      {isRevealed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="pointer-events-none absolute top-2 right-3 text-[#D6336C]"
        >
          <Sparkles className="w-4 h-4 text-[#E8C5A0]" />
        </motion.div>
      )}
    </div>
  );
}

export interface ScratchCardsChapterProps {
  rewards: ScratchReward[];
  scratchedIds: string[];
  onRevealReward: (id: string) => void;
  onContinueToGiftBox: () => void;
}

export function ScratchCardsChapter({
  rewards,
  scratchedIds,
  onRevealReward,
  onContinueToGiftBox,
}: ScratchCardsChapterProps) {
  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55 }}
      className="relative z-20 min-h-dvh w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-16 pb-8 safe-inset-padding select-none"
      aria-label="Little Surprises From Me"
    >
      <header className="text-center max-w-lg">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#D6336C]/85 font-semibold">
          Promises &amp; Treats • {scratchedIds.length} / {rewards.length}
        </span>
        <h2 className="mt-1 font-serif text-2xl sm:text-4xl font-medium text-[#261327]">
          Little Surprises From Me
        </h2>
        <p className="mt-1 font-sans text-xs sm:text-sm text-[#261327]/70">
          Scratch each rose-gold card with your finger or cursor (or tap Reveal)
        </p>
      </header>

      <div className="my-5 w-full max-w-4xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {rewards.map((reward) => (
          <ScratchCardItem
            key={reward.id}
            reward={reward}
            isRevealed={scratchedIds.includes(reward.id)}
            onReveal={onRevealReward}
          />
        ))}
      </div>

      <MagneticButton
        type="button"
        onClick={onContinueToGiftBox}
        className="liquid-glass-light inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-sans font-semibold text-[#D6336C] shadow-xl hover:scale-[1.03] cursor-pointer"
      >
        <Gift className="w-4 h-4" />
        <span>Open Your Gift Box ♡</span>
        <ArrowRight className="w-4 h-4" />
      </MagneticButton>
    </motion.section>
  );
}

"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Check,
  Flower2,
} from "lucide-react";
import { UNIVERSE_CONFIG } from "@/config/universe.config";
import type {
  GamePreferences,
  ThisOrThatChoice,
  ThisOrThatPrompt,
} from "@/types/phase3";
import type { MemoryPhoto } from "@/types/content";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

type GameTabId = "catch" | "match" | "this-or-that" | "connect";

export interface MiniGamesProps {
  memories: MemoryPhoto[];
  thisOrThatPrompts: ThisOrThatPrompt[];
  gamePrefs: GamePreferences;
  reducedMotion: boolean;
  onUpdateGamePrefs: (next: GamePreferences) => void;
  onContinueToGarden: () => void;
}

/* ============================================================================
 * GAME 1 — Catch My Heart (20s canvas game with particles & ramping speed)
 * ============================================================================ */
interface FallingHeart {
  id: number;
  x: number;
  y: number;
  size: number;
  speed: number;
  sway: number;
  hue: string;
}

interface BurstDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

function drawGlossyHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 28;
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-18, -2, -24, -18, -10, -22);
  ctx.bezierCurveTo(-3, -24, 0, -17, 0, -14);
  ctx.bezierCurveTo(0, -17, 3, -24, 10, -22);
  ctx.bezierCurveTo(24, -18, 18, -2, 0, 10);
  ctx.closePath();

  const grad = ctx.createRadialGradient(-5, -14, 2, 0, -6, 22);
  grad.addColorStop(0, "#FFF8FB");
  grad.addColorStop(0.45, color);
  grad.addColorStop(1, "#D6336C");
  ctx.fillStyle = grad;
  ctx.shadowColor = "rgba(255, 105, 158, 0.55)";
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.restore();
}

function CatchMyHeartGame({
  bestScore,
  reducedMotion,
  onSaveScore,
}: {
  bestScore: number;
  reducedMotion: boolean;
  onSaveScore: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"ready" | "playing" | "done">("ready");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);

  const heartsRef = useRef<FallingHeart[]>([]);
  const burstsRef = useRef<BurstDot[]>([]);
  const scoreRef = useRef(0);
  const onSaveRef = useRef(onSaveScore);

  useEffect(() => {
    onSaveRef.current = onSaveScore;
  }, [onSaveScore]);

  const startGame = () => {
    heartsRef.current = [];
    burstsRef.current = [];
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(20);
    setStatus("playing");
  };

  useEffect(() => {
    if (status !== "playing") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.clientWidth || 340;
    const height = canvas.clientHeight || 300;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    let rafId = 0;
    const startTime = performance.now();
    let lastTime = startTime;
    let spawnAcc = 0;
    let nextId = 1;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsedSec = (now - startTime) / 1000;
      const remaining = Math.max(0, Math.ceil(20 - elapsedSec));
      setTimeLeft(remaining);

      if (elapsedSec >= 20) {
        setStatus("done");
        onSaveRef.current(scoreRef.current);
        return;
      }

      // Increasing difficulty over 20s
      const difficulty = 1 + (elapsedSec / 20) * 1.45;
      const spawnInterval = Math.max(0.24, 0.58 - elapsedSec * 0.016);
      spawnAcc += dt;
      if (spawnAcc >= spawnInterval) {
        spawnAcc = 0;
        const pad = 26;
        heartsRef.current.push({
          id: nextId++,
          x: pad + Math.random() * Math.max(40, width - pad * 2),
          y: -24,
          size: 26 + Math.random() * 10,
          speed: (95 + Math.random() * 65) * difficulty,
          sway: Math.random() * Math.PI * 2,
          hue: nextId % 4 === 0 ? "#E8C5A0" : "#FF699E",
        });
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Update & draw falling hearts
      const nextHearts: FallingHeart[] = [];
      for (const h of heartsRef.current) {
        h.y += h.speed * dt;
        const xOffset = reducedMotion ? 0 : Math.sin(elapsedSec * 2.5 + h.sway) * 14;
        if (h.y < height + 32) {
          drawGlossyHeart(ctx, h.x + xOffset, h.y, h.size, h.hue);
          nextHearts.push(h);
        }
      }
      heartsRef.current = nextHearts;

      // Update & draw particle explosions
      const nextBursts: BurstDot[] = [];
      for (const b of burstsRef.current) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt * 2.4;
        if (b.life > 0) {
          ctx.globalAlpha = Math.max(0, b.life);
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
          nextBursts.push(b);
        }
      }
      ctx.globalAlpha = 1;
      burstsRef.current = nextBursts;

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, status]);

  const handleCanvasTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (status !== "playing") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const hitIdx = heartsRef.current.findIndex((h) => {
      const dist = Math.hypot(h.x - px, h.y - py);
      return dist <= h.size + 16;
    });

    if (hitIdx !== -1) {
      const hit = heartsRef.current[hitIdx];
      heartsRef.current.splice(hitIdx, 1);
      scoreRef.current += 1;
      setScore(scoreRef.current);

      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        const spd = 70 + Math.random() * 80;
        burstsRef.current.push({
          x: hit.x,
          y: hit.y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 1,
          color: i % 2 === 0 ? "#FF699E" : "#E8C5A0",
        });
      }
    }
  };

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full flex items-center justify-between text-xs font-sans font-semibold text-[#261327] mb-3 px-1">
        <span className="inline-flex items-center gap-1.5 text-[#D6336C]">
          <Heart className="w-4 h-4 fill-[#FF699E]" />
          <span>Score: {score}</span>
          {bestScore > 0 && (
            <span className="text-[#261327]/55 font-normal">(Best: {bestScore})</span>
          )}
        </span>
        <span className="tabular-nums rounded-full bg-[#FFE4EF] px-3 py-1 text-[#D6336C]">
          {timeLeft}s
        </span>
      </div>

      <div className="relative w-full h-72 sm:h-80 rounded-3xl bg-gradient-to-b from-[#FFF8FB]/90 to-[#FFE4EF]/75 border border-[#FFB7D5]/70 overflow-hidden shadow-inner">
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasTap}
          className="w-full h-full block touch-none cursor-pointer"
        />

        {status === "ready" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#FFF8FB]/60 backdrop-blur-sm">
            <p className="font-serif italic text-lg text-[#261327]">
              Tap as many falling hearts as you can in 20 seconds!
            </p>
            <button
              type="button"
              onClick={startGame}
              className="mt-4 rounded-full bg-[#D6336C] text-white px-6 py-2.5 text-sm font-sans font-semibold shadow-lg hover:bg-[#b82558] active:scale-95 transition-all cursor-pointer"
            >
              Start Catching ♡
            </button>
          </div>
        )}

        {status === "done" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#FFF8FB]/85 backdrop-blur-md">
            <p className="font-script text-4xl text-[#D6336C]">
              You caught {score} hearts!
            </p>
            <p className="mt-2 font-serif italic text-sm sm:text-base text-[#261327]/85 max-w-xs">
              Even if you missed a few, mine already belongs completely to you. ♡
            </p>
            <button
              type="button"
              onClick={startGame}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-5 py-2 text-xs font-sans font-semibold hover:bg-[#FFB7D5]/60 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Play Again</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * GAME 2 — Memory Match (12 pink-backed 3D flip cards)
 * ============================================================================ */
interface MatchCard {
  uid: string;
  pairId: string;
  label: string;
  emoji: string;
  photoSrc?: string;
}

function buildShuffledDeck(memories: MemoryPhoto[], shuffleSeed: number): MatchCard[] {
  const symbols = [
    { pairId: "p1", label: "Spark", emoji: "💗", photoSrc: memories[0]?.src },
    { pairId: "p2", label: "Sunset", emoji: "🌅", photoSrc: memories[1]?.src },
    { pairId: "p3", label: "Coffee", emoji: "☕", photoSrc: memories[2]?.src },
    { pairId: "p4", label: "Rose", emoji: "🌹" },
    { pairId: "p5", label: "Stars", emoji: "✨" },
    { pairId: "p6", label: "Forever", emoji: "💍" },
  ];

  const doubled: MatchCard[] = [];
  symbols.forEach((s) => {
    doubled.push({ ...s, uid: `${s.pairId}-a` });
    doubled.push({ ...s, uid: `${s.pairId}-b` });
  });

  // Deterministic seeded Fisher-Yates shuffle
  let seed = 9001 + shuffleSeed * 7919;
  for (let i = doubled.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    const j = seed % (i + 1);
    const tmp = doubled[i];
    doubled[i] = doubled[j];
    doubled[j] = tmp;
  }
  return doubled;
}

function MemoryMatchGame({
  memories,
  bestMoves,
  onWin,
}: {
  memories: MemoryPhoto[];
  bestMoves: number | null;
  onWin: (moves: number) => void;
}) {
  const [deckSeed, setDeckSeed] = useState(1);
  const deck = useMemo(
    () => buildShuffledDeck(memories, deckSeed),
    [deckSeed, memories]
  );
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const resetGame = () => {
    setFlippedIndices([]);
    setMatchedPairs([]);
    setMoves(0);
    setLocked(false);
    setDeckSeed((s) => s + 1);
  };

  const handleCardTap = (idx: number) => {
    if (locked) return;
    const card = deck[idx];
    if (!card) return;
    if (flippedIndices.includes(idx) || matchedPairs.includes(card.pairId)) return;

    const nextFlipped = [...flippedIndices, idx];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const first = deck[nextFlipped[0]];
      const second = deck[nextFlipped[1]];

      if (first && second && first.pairId === second.pairId) {
        const nextMatched = [...matchedPairs, first.pairId];
        setMatchedPairs(nextMatched);
        setFlippedIndices([]);
        if (nextMatched.length === 6) {
          onWin(nextMoves);
        }
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setFlippedIndices([]);
          setLocked(false);
        }, 720);
      }
    }
  };

  const won = matchedPairs.length === 6;

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full flex items-center justify-between text-xs font-sans font-semibold text-[#261327] mb-3 px-1">
        <span className="text-[#D6336C]">
          Pairs: {matchedPairs.length} / 6
        </span>
        <span className="text-[#261327]/75">
          Moves: {moves}
          {bestMoves !== null ? ` (Best: ${bestMoves})` : ""}
        </span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 w-full">
        {deck.map((card, idx) => {
          const isRevealed =
            flippedIndices.includes(idx) || matchedPairs.includes(card.pairId);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCardTap(idx)}
              aria-label={isRevealed ? card.label : "Hidden memory card"}
              className="relative h-20 sm:h-24 [perspective:700px] cursor-pointer"
            >
              <div
                className="relative w-full h-full transition-transform duration-500 [transform-style:preserve-3d]"
                style={{
                  transform: isRevealed ? "rotateY(180deg)" : "rotateY(0deg)",
                }}
              >
                {/* Pink Card Back */}
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#FFB7D5] to-[#FF699E] border border-[#FFF8FB]/75 shadow-md flex items-center justify-center [backface-visibility:hidden]">
                  <Heart className="w-5 h-5 text-[#FFF8FB] fill-[#FFF8FB]/30" />
                </div>

                {/* Revealed Front */}
                <div className="absolute inset-0 rounded-2xl bg-[#FFF8FB] border border-[#E8C5A0] shadow-md flex flex-col items-center justify-center p-1.5 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                  {card.photoSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={card.photoSrc}
                      alt={card.label}
                      className="w-10 h-10 rounded-lg object-cover"
                    />
                  ) : (
                    <span className="text-2xl">{card.emoji}</span>
                  )}
                  <span className="mt-1 text-[10px] font-sans font-medium text-[#261327]">
                    {card.label}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {won && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 text-center"
        >
          <p className="font-serif italic text-base text-[#D6336C]">
            Matched in {moves} moves—you remember every piece of us! ♡
          </p>
          <button
            type="button"
            onClick={resetGame}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-1.5 text-xs font-sans font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Play Again</span>
          </button>
        </motion.div>
      )}
    </div>
  );
}

/* ============================================================================
 * GAME 3 — This or That (Swipeable romantic cards)
 * ============================================================================ */
function ThisOrThatGame({
  prompts,
  savedChoices,
  onSaveChoice,
}: {
  prompts: ThisOrThatPrompt[];
  savedChoices: ThisOrThatChoice[];
  onSaveChoice: (choices: ThisOrThatChoice[]) => void;
}) {
  const [index, setIndex] = useState(0);
  const dragStartRef = useRef<number | null>(null);

  const done = index >= prompts.length;
  const active = prompts[index];

  const pickOption = useCallback(
    (side: "left" | "right") => {
      if (!active) return;
      const chosenOption =
        side === "left" ? active.leftLabel : active.rightLabel;
      const record: ThisOrThatChoice = {
        promptId: active.id,
        promptLabel: `${active.leftLabel} or ${active.rightLabel}?`,
        chosenOption,
        chosenAt: new Date().toISOString(),
      };
      const filtered = savedChoices.filter((c) => c.promptId !== active.id);
      onSaveChoice([...filtered, record]);
      setIndex((i) => i + 1);
    },
    [active, onSaveChoice, savedChoices]
  );

  return (
    <div className="flex flex-col items-center w-full">
      {!done && active ? (
        <>
          <p className="text-xs font-sans text-[#D6336C] font-semibold mb-3">
            Card {index + 1} of {prompts.length} • Swipe or tap your favourite
          </p>

          <motion.div
            key={active.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onPointerDown={(e) => {
              dragStartRef.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (dragStartRef.current === null) return;
              const dx = e.clientX - dragStartRef.current;
              dragStartRef.current = null;
              if (dx < -45) pickOption("left");
              else if (dx > 45) pickOption("right");
            }}
            className="w-full rounded-3xl bg-[#FFF8FB]/90 border border-[#FFB7D5]/75 p-5 shadow-lg text-center touch-pan-y"
          >
            <p className="font-serif italic text-lg text-[#261327] mb-4">
              {active.leftLabel} or {active.rightLabel}?
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => pickOption("left")}
                className="rounded-2xl bg-[#FFE4EF] hover:bg-[#FFB7D5]/55 p-4 flex flex-col items-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                <span className="text-2xl">{active.leftEmoji}</span>
                <span className="font-sans text-xs sm:text-sm font-semibold text-[#261327]">
                  {active.leftLabel}
                </span>
              </button>
              <button
                type="button"
                onClick={() => pickOption("right")}
                className="rounded-2xl bg-[#FFE4EF] hover:bg-[#FFB7D5]/55 p-4 flex flex-col items-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                <span className="text-2xl">{active.rightEmoji}</span>
                <span className="font-sans text-xs sm:text-sm font-semibold text-[#261327]">
                  {active.rightLabel}
                </span>
              </button>
            </div>
          </motion.div>
        </>
      ) : (
        <div className="w-full text-center space-y-3">
          <p className="font-script text-3xl text-[#D6336C]">
            All {prompts.length} preferences saved! ♡
          </p>
          <div className="max-h-44 overflow-y-auto space-y-1.5 text-left px-1">
            {savedChoices.map((c) => (
              <div
                key={c.promptId}
                className="rounded-xl bg-[#FFF8FB]/80 px-3 py-2 text-xs flex items-center justify-between gap-2"
              >
                <span className="text-[#261327]/70 truncate">{c.promptLabel}</span>
                <span className="font-semibold text-[#D6336C] shrink-0">
                  {c.chosenOption}
                </span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setIndex(0)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-1.5 text-xs font-sans font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay Cards</span>
          </button>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * GAME 4 — Connect Our Hearts (Interactive Heart Constellation)
 * ============================================================================ */
const CONSTELLATION_STARS = [
  { id: 1, x: 150, y: 82 },
  { id: 2, x: 120, y: 46 },
  { id: 3, x: 75, y: 44 },
  { id: 4, x: 46, y: 78 },
  { id: 5, x: 54, y: 126 },
  { id: 6, x: 96, y: 170 },
  { id: 7, x: 150, y: 212 },
  { id: 8, x: 204, y: 170 },
  { id: 9, x: 246, y: 126 },
  { id: 10, x: 254, y: 78 },
  { id: 11, x: 225, y: 44 },
  { id: 12, x: 180, y: 46 },
];

function ConnectOurHeartsGame({
  alreadyCompleted,
  onComplete,
}: {
  alreadyCompleted: boolean;
  onComplete: () => void;
}) {
  const [connectedCount, setConnectedCount] = useState(
    alreadyCompleted ? CONSTELLATION_STARS.length : 1
  );
  const completed = connectedCount >= CONSTELLATION_STARS.length;

  const handleStarTap = (starIndex: number) => {
    if (completed) return;
    if (starIndex === connectedCount) {
      const next = connectedCount + 1;
      setConnectedCount(next);
      if (next >= CONSTELLATION_STARS.length) {
        onComplete();
      }
    }
  };

  const handleCompleteAssist = () => {
    setConnectedCount(CONSTELLATION_STARS.length);
    onComplete();
  };

  const handleReplay = () => {
    setConnectedCount(1);
  };

  return (
    <div className="flex flex-col items-center w-full">
      <p className="text-xs font-sans text-[#D6336C] font-semibold mb-2">
        {completed
          ? "Our constellation is complete! ✨"
          : `Tap star #${connectedCount + 1} to connect our heart (${connectedCount}/${CONSTELLATION_STARS.length})`}
      </p>

      <div className="relative w-full max-w-[300px] aspect-[300/240] rounded-3xl bg-gradient-to-b from-[#261327] via-[#3A173B] to-[#571E4B] border border-[#E8C5A0]/55 shadow-xl overflow-hidden">
        <svg viewBox="0 0 300 240" className="w-full h-full select-none">
          {/* Completed constellation lines */}
          {CONSTELLATION_STARS.slice(0, connectedCount).map((star, idx) => {
            if (idx === 0) return null;
            const prev = CONSTELLATION_STARS[idx - 1];
            return (
              <line
                key={`line-${star.id}`}
                x1={prev.x}
                y1={prev.y}
                x2={star.x}
                y2={star.y}
                stroke="#FFB7D5"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            );
          })}

          {completed && (
            <line
              x1={CONSTELLATION_STARS[CONSTELLATION_STARS.length - 1].x}
              y1={CONSTELLATION_STARS[CONSTELLATION_STARS.length - 1].y}
              x2={CONSTELLATION_STARS[0].x}
              y2={CONSTELLATION_STARS[0].y}
              stroke="#E8C5A0"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {/* Glowing Stars */}
          {CONSTELLATION_STARS.map((star, idx) => {
            const isConnected = idx < connectedCount;
            const isNext = idx === connectedCount && !completed;
            return (
              <g
                key={star.id}
                onClick={() => handleStarTap(idx)}
                className="cursor-pointer"
              >
                <circle
                  cx={star.x}
                  cy={star.y}
                  r={isNext ? 14 : 11}
                  fill="transparent"
                />
                <circle
                  cx={star.x}
                  cy={star.y}
                  r={isNext ? 7 : isConnected ? 5 : 4}
                  fill={isNext ? "#E8C5A0" : isConnected ? "#FF699E" : "#FFF8FB"}
                  opacity={isConnected || isNext ? 1 : 0.45}
                />
                {!completed && (
                  <text
                    x={star.x}
                    y={star.y - 10}
                    textAnchor="middle"
                    fontSize="8"
                    fill="#FFE4EF"
                    opacity={isNext ? 1 : 0.55}
                  >
                    {star.id}
                  </text>
                )}
              </g>
            );
          })}

          {/* Names revealed inside completed heart */}
          {completed && (
            <g>
              <text
                x="150"
                y="122"
                textAnchor="middle"
                fontFamily="Georgia, serif"
                fontStyle="italic"
                fontSize="16"
                fill="#FFF8FB"
              >
                {UNIVERSE_CONFIG.partner.authorName} ♡{" "}
                {UNIVERSE_CONFIG.partner.girlfriendName}
              </text>
              <circle cx="95" cy="95" r="2.5" fill="#E8C5A0" />
              <circle cx="205" cy="95" r="2.5" fill="#E8C5A0" />
              <circle cx="150" cy="155" r="3" fill="#FF699E" />
            </g>
          )}
        </svg>
      </div>

      <div className="mt-3 flex items-center gap-3">
        {!completed ? (
          <button
            type="button"
            onClick={handleCompleteAssist}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-1.5 text-xs font-sans font-semibold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Complete Constellation</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-1.5 text-xs font-sans font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Connect Again</span>
          </button>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * MAIN MINI-GAMES CHAPTER HUB
 * ============================================================================ */
export function MiniGamesChapter({
  memories,
  thisOrThatPrompts,
  gamePrefs,
  reducedMotion,
  onUpdateGamePrefs,
  onContinueToGarden,
}: MiniGamesProps) {
  const [activeTab, setActiveTab] = useState<GameTabId>("catch");

  const tabs: Array<{ id: GameTabId; label: string; done?: boolean }> = [
    { id: "catch", label: "Catch Heart", done: gamePrefs.catchHeartHighScore > 0 },
    { id: "match", label: "Memory Match", done: gamePrefs.memoryMatchBestMoves !== null },
    {
      id: "this-or-that",
      label: "This or That",
      done: gamePrefs.thisOrThatChoices.length >= thisOrThatPrompts.length,
    },
    { id: "connect", label: "Constellation", done: gamePrefs.connectHeartsCompleted },
  ];

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55 }}
      className="relative z-20 min-h-dvh w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-16 pb-8 safe-inset-padding select-none"
      aria-label="Just a Little More Fun"
    >
      <header className="text-center max-w-lg">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#D6336C]/85 font-semibold">
          Playful Break • Optional
        </span>
        <h2 className="mt-1 font-serif text-2xl sm:text-4xl font-medium text-[#261327]">
          Just a Little More Fun
        </h2>
      </header>

      {/* Game Selector Tabs */}
      <div className="my-3 flex flex-wrap items-center justify-center gap-1.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-sans font-semibold transition-all cursor-pointer ${
                active
                  ? "bg-[#D6336C] text-white shadow-md"
                  : "liquid-glass-light text-[#261327]/80 hover:text-[#D6336C]"
              }`}
            >
              <span>{tab.label}</span>
              {tab.done && <Check className="w-3 h-3" />}
            </button>
          );
        })}
      </div>

      {/* Active Mini-Game Surface */}
      <div className="w-full max-w-lg liquid-glass-light rounded-[30px] p-5 sm:p-6 shadow-2xl">
        <AnimatePresence mode="wait">
          {activeTab === "catch" && (
            <motion.div
              key="catch"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <CatchMyHeartGame
                bestScore={gamePrefs.catchHeartHighScore}
                reducedMotion={reducedMotion}
                onSaveScore={(score) => {
                  if (score > gamePrefs.catchHeartHighScore) {
                    onUpdateGamePrefs({
                      ...gamePrefs,
                      catchHeartHighScore: score,
                    });
                  }
                }}
              />
            </motion.div>
          )}

          {activeTab === "match" && (
            <motion.div
              key="match"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <MemoryMatchGame
                memories={memories}
                bestMoves={gamePrefs.memoryMatchBestMoves}
                onWin={(moves) => {
                  const prev = gamePrefs.memoryMatchBestMoves;
                  if (prev === null || moves < prev) {
                    onUpdateGamePrefs({
                      ...gamePrefs,
                      memoryMatchBestMoves: moves,
                    });
                  }
                }}
              />
            </motion.div>
          )}

          {activeTab === "this-or-that" && (
            <motion.div
              key="this-or-that"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <ThisOrThatGame
                prompts={thisOrThatPrompts}
                savedChoices={gamePrefs.thisOrThatChoices}
                onSaveChoice={(choices) =>
                  onUpdateGamePrefs({
                    ...gamePrefs,
                    thisOrThatChoices: choices,
                  })
                }
              />
            </motion.div>
          )}

          {activeTab === "connect" && (
            <motion.div
              key="connect"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <ConnectOurHeartsGame
                alreadyCompleted={gamePrefs.connectHeartsCompleted}
                onComplete={() =>
                  onUpdateGamePrefs({
                    ...gamePrefs,
                    connectHeartsCompleted: true,
                  })
                }
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Next Chapter CTA */}
      <div className="mt-4 flex flex-col items-center gap-2">
        <MagneticButton
          type="button"
          onClick={onContinueToGarden}
          className="liquid-glass-light inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-sans font-semibold text-[#D6336C] shadow-lg hover:scale-[1.03] cursor-pointer"
        >
          <Flower2 className="w-4 h-4" />
          <span>Enter Magical Wishing Garden ♡</span>
          <ArrowRight className="w-4 h-4" />
        </MagneticButton>
      </div>
    </motion.section>
  );
}

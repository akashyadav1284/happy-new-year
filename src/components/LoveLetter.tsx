"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  Sparkles,
  FastForward,
  RotateCcw,
  ArrowRight,
} from "lucide-react";
import type { LoveLetterContent } from "@/types/content";
import type { PerformanceTier, PointerOffset } from "@/types/universe";
import { createHeartGeometry } from "@/lib/three/heartGeometry";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

export type EnvelopeState = "sealed" | "opening" | "opened";

function createEnvelopePaperTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#FFDCEB";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const x = (i * 89) % 256;
      const y = (i * 151) % 256;
      ctx.fillStyle =
        i % 2 === 0 ? "rgba(255,255,255,0.12)" : "rgba(214,51,108,0.05)";
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface LoveLetter3DProps {
  envelopeState: EnvelopeState;
  openProgress: number; // 0..1
  pointer: PointerOffset;
  tier: PerformanceTier;
  reducedMotion: boolean;
  onTapSeal: () => void;
}

export function LoveLetter3D({
  envelopeState,
  openProgress,
  pointer,
  tier,
  reducedMotion,
  onTapSeal,
}: LoveLetter3DProps) {
  const { viewport } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const flapRef = useRef<THREE.Group>(null);
  const sealRef = useRef<THREE.Group>(null);
  const letterRef = useRef<THREE.Group>(null);

  const paperTex = useMemo(() => createEnvelopePaperTexture(), []);
  const sealHeartGeo = useMemo(
    () =>
      createHeartGeometry({
        curveSegments: tier === "minimal" ? 16 : 24,
        bevelSegments: 5,
        scale: 0.14,
      }),
    [tier]
  );

  // Triangular top flap geometry hinged along y = 0
  const flapGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.35, 0);
    shape.lineTo(1.35, 0);
    shape.lineTo(0, -0.92);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);

  useEffect(() => {
    return () => {
      paperTex.dispose();
      sealHeartGeo.dispose();
      flapGeo.dispose();
    };
  }, [flapGeo, paperTex, sealHeartGeo]);

  const envScale = Math.min(
    1.0,
    Math.max(0.54, Math.min(viewport.width / 4.4, viewport.height / 5.4))
  );

  useFrame((state) => {
    const cam = state.camera;
    const elapsed = state.clock.elapsedTime;

    const targetZ =
      envelopeState === "opened"
        ? 6.6
        : viewport.width < 5
        ? viewport.height < 6
          ? 6.3
          : 5.8
        : 4.9;

    cam.position.x = THREE.MathUtils.lerp(
      cam.position.x,
      reducedMotion ? 0 : pointer.x * 0.25,
      0.06
    );
    cam.position.y = THREE.MathUtils.lerp(
      cam.position.y,
      0.1 + (reducedMotion ? 0 : -pointer.y * 0.18),
      0.06
    );
    cam.position.z = THREE.MathUtils.lerp(cam.position.z, targetZ, 0.06);
    cam.lookAt(0, 0, 0);

    if (groupRef.current) {
      const floatY = reducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.07;
      const sinkY = envelopeState === "opened" ? -0.95 : 0.08;
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        sinkY + floatY,
        0.08
      );
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        reducedMotion ? 0 : pointer.x * 0.2,
        0.06
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        reducedMotion ? 0 : -pointer.y * 0.12 - 0.06,
        0.06
      );
    }

    // 0..0.28: Wax seal lifts and fades; 0.20..0.62: Flap opens; 0.45..1.0: Letter slides out & unfolds
    if (sealRef.current) {
      const sealLift = THREE.MathUtils.clamp(openProgress / 0.28, 0, 1);
      sealRef.current.position.z = 0.09 + sealLift * 0.45;
      sealRef.current.position.y = -0.14 + sealLift * 0.25;
      sealRef.current.scale.setScalar(1 - sealLift * 0.75);
      sealRef.current.visible = sealLift < 0.96;
    }

    if (flapRef.current) {
      const flapT = THREE.MathUtils.clamp((openProgress - 0.18) / 0.45, 0, 1);
      const eased = flapT * flapT * (3 - 2 * flapT);
      flapRef.current.rotation.x = -eased * Math.PI * 0.92;
    }

    if (letterRef.current) {
      const slideT = THREE.MathUtils.clamp((openProgress - 0.45) / 0.55, 0, 1);
      const eased = 1 - Math.pow(1 - slideT, 2.2);
      letterRef.current.position.y = -0.1 + eased * 1.25;
      letterRef.current.position.z = 0.025 + eased * 0.22;
      letterRef.current.scale.y = 0.55 + eased * 0.45;
    }
  });

  return (
    <group ref={groupRef} scale={envScale}>
      {/* Envelope Back Body */}
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[2.72, 1.78, 0.04]} />
        <meshStandardMaterial map={paperTex} color="#FFD7E8" roughness={0.78} />
      </mesh>

      {/* Golden Decorative Frame Edge */}
      <mesh position={[0, 0, -0.042]}>
        <boxGeometry args={[2.78, 1.84, 0.015]} />
        <meshStandardMaterial
          color="#E8C5A0"
          metalness={0.68}
          roughness={0.28}
        />
      </mesh>

      {/* Sliding Folded Letter Inside Pocket */}
      <group ref={letterRef} position={[0, -0.1, 0.02]}>
        <mesh>
          <planeGeometry args={[2.36, 1.48]} />
          <meshStandardMaterial color="#FFF9FC" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.2, 0.005]}>
          <planeGeometry args={[1.6, 0.025]} />
          <meshBasicMaterial color="#FFB7D5" />
        </mesh>
        <mesh position={[0, 0, 0.005]}>
          <planeGeometry args={[1.8, 0.025]} />
          <meshBasicMaterial color="#E8C5A0" />
        </mesh>
      </group>

      {/* Envelope Front Pocket */}
      <mesh position={[0, -0.16, 0.04]}>
        <planeGeometry args={[2.7, 1.44]} />
        <meshStandardMaterial
          map={paperTex}
          color="#FFE4EF"
          roughness={0.76}
        />
      </mesh>

      {/* Hinged Top Flap */}
      <group ref={flapRef} position={[0, 0.88, 0.05]}>
        <mesh geometry={flapGeo}>
          <meshStandardMaterial
            map={paperTex}
            color="#FFCDE2"
            roughness={0.72}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Heart-Shaped Red Wax Seal */}
      <group
        ref={sealRef}
        position={[0, -0.14, 0.09]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 8) return;
          onTapSeal();
        }}
        onPointerOver={() => {
          if (envelopeState === "sealed") {
            document.body.style.cursor = "pointer";
          }
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.25, 0.27, 0.05, 28]} />
          <meshPhysicalMaterial
            color="#C91F49"
            emissive="#8F1132"
            emissiveIntensity={0.25}
            roughness={0.22}
            clearcoat={0.85}
          />
        </mesh>
        <mesh geometry={sealHeartGeo} position={[0, 0, 0.03]}>
          <meshStandardMaterial
            color="#E8C5A0"
            emissive="#FF699E"
            emissiveIntensity={0.25}
            metalness={0.55}
            roughness={0.25}
          />
        </mesh>
      </group>
    </group>
  );
}

export interface LoveLetterOverlayProps {
  letter: LoveLetterContent;
  envelopeState: EnvelopeState;
  webglSupported: boolean;
  reducedMotion: boolean;
  onTapSeal: () => void;
  onReplayLetter: () => void;
  onContinueToEnding: () => void;
}

export function LoveLetterOverlay({
  letter,
  envelopeState,
  webglSupported,
  reducedMotion,
  onTapSeal,
  onReplayLetter,
  onContinueToEnding,
}: LoveLetterOverlayProps) {
  const [revealedCount, setRevealedCount] = useState(0);
  const [typingSeed, setTypingSeed] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const totalChars = letter.body.length;
  const effectiveRevealed =
    reducedMotion && envelopeState === "opened" ? totalChars : revealedCount;
  const typingComplete = effectiveRevealed >= totalChars;

  // Typing / handwriting reveal animation once envelope opens
  useEffect(() => {
    if (envelopeState !== "opened" || reducedMotion) return;

    const rafStart = requestAnimationFrame(() => {
      setRevealedCount(0);
    });

    const interval = window.setInterval(() => {
      setRevealedCount((prev) => {
        if (prev >= totalChars) {
          window.clearInterval(interval);
          return totalChars;
        }
        return prev + 2;
      });
    }, 26);

    return () => {
      cancelAnimationFrame(rafStart);
      window.clearInterval(interval);
    };
  }, [envelopeState, reducedMotion, totalChars, typingSeed]);

  const handleReplay = () => {
    setRevealedCount(0);
    setTypingSeed((s) => s + 1);
    onReplayLetter();
  };

  const visibleText = letter.body.slice(0, effectiveRevealed);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7 }}
      className="pointer-events-none relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      aria-label={letter.chapterTitle}
    >
      {/* Chapter Header */}
      <header className="text-center max-w-lg shrink-0">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#D6336C]/80 font-semibold">
          Chapter IV • Love Letter
        </span>
        <h2 className="mt-1 font-serif text-[clamp(1.45rem,5.5vw,2.25rem)] font-medium text-[#261327] leading-tight">
          {letter.chapterTitle}
        </h2>
        {envelopeState !== "opened" && (
          <p className="mt-1 font-serif italic text-[clamp(0.95rem,3.6vw,1.15rem)] text-[#D6336C]">
            {letter.envelopePrompt}
          </p>
        )}
      </header>

      {/* Center visual zone for 3D envelope or non-WebGL fallback when not opened */}
      {envelopeState !== "opened" && (
        <div className="flex-1 min-h-[160px] sm:min-h-[210px] w-full flex flex-col items-center justify-center">
          {!webglSupported && (
            <div className="pointer-events-auto flex flex-col items-center">
              <button
                type="button"
                onClick={onTapSeal}
                className="relative w-64 sm:w-80 h-44 rounded-2xl bg-gradient-to-br from-[#FFE4EF] to-[#FFB7D5] border-2 border-[#E8C5A0] shadow-2xl flex flex-col items-center justify-center cursor-pointer hover:scale-[1.03] active:scale-[0.98] transition-transform"
              >
                <div className="w-14 h-14 rounded-full bg-[#C91F49] border-2 border-[#E8C5A0] shadow-lg flex items-center justify-center">
                  <Heart className="w-6 h-6 text-[#FFE4EF] fill-[#FFE4EF]" />
                </div>
                <span className="mt-3 font-serif italic text-sm text-[#261327]">
                  Tap wax seal to open
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Unfolded Scrollable Letter Sheet */}
      <AnimatePresence>
        {envelopeState === "opened" && (
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto my-3 w-full max-w-xl rounded-[26px] bg-[#FFF8FB]/94 backdrop-blur-md border border-[#E8C5A0]/70 shadow-[0_20px_60px_rgba(214,51,108,0.18)] p-5 sm:p-8 flex flex-col"
          >
            <div
              ref={scrollContainerRef}
              className="max-h-[50dvh] min-h-[180px] overflow-y-auto pr-2 space-y-4 text-[#261327]"
            >
              <p className="font-serif text-base sm:text-lg leading-relaxed whitespace-pre-wrap">
                {visibleText}
                {!typingComplete && (
                  <span
                    className="inline-block w-[2px] h-5 bg-[#D6336C] ml-0.5 align-middle animate-pulse"
                    aria-hidden="true"
                  />
                )}
              </p>

              {/* Animated Handwritten Signature & Glowing Heart */}
              <AnimatePresence>
                {typingComplete && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="pt-2 flex items-center gap-2.5"
                  >
                    <span className="font-script text-4xl sm:text-5xl text-[#D6336C]">
                      {letter.signature}
                    </span>
                    <Heart className="w-5 h-5 text-[#FF699E] fill-[#FF699E] drop-shadow-[0_0_10px_rgba(255,105,158,0.85)] animate-pulse" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Letter Toolbar: Skip typing / Replay */}
            <div className="mt-5 pt-3 border-t border-[#FFB7D5]/40 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {!typingComplete && (
                  <button
                    type="button"
                    onClick={() => setRevealedCount(totalChars)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] px-4 py-2 text-xs font-sans font-semibold text-[#D6336C] hover:bg-[#FFB7D5]/60 cursor-pointer"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    <span>Skip typing</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleReplay}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] px-4 py-2 text-xs font-sans font-semibold text-[#261327]/85 hover:bg-[#FFB7D5]/60 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay letter</span>
                </button>
              </div>

              <span className="inline-flex items-center gap-1 text-[11px] font-sans text-[#D6336C]/80">
                <Sparkles className="w-3 h-3 text-[#E8C5A0]" />
                <span>Written for you</span>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom CTA */}
      <div className="pointer-events-auto w-full max-w-md flex flex-col items-center gap-3 mt-auto">
        {envelopeState === "sealed" && (
          <MagneticButton
            type="button"
            onClick={onTapSeal}
            className="liquid-glass-light min-h-[46px] inline-flex items-center gap-2.5 rounded-full px-7 py-3 text-sm sm:text-base font-sans font-semibold text-[#D6336C] shadow-xl hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
          >
            <Heart className="w-4 h-4 fill-[#FF699E]/35" />
            <span>Open My Letter ♡</span>
          </MagneticButton>
        )}

        {envelopeState === "opening" && (
          <div className="flex flex-col items-center gap-2">
            <p className="font-serif italic text-sm text-[#D6336C]">
              Breaking the seal...
            </p>
            <button
              type="button"
              onClick={onContinueToEnding}
              className="min-h-[44px] rounded-full bg-[#FFF8FB]/85 border border-[#FFB7D5] px-4 py-2 text-xs font-sans font-semibold text-[#D6336C] cursor-pointer"
            >
              Skip →
            </button>
          </div>
        )}

        {envelopeState === "opened" && (
          <MagneticButton
            type="button"
            onClick={onContinueToEnding}
            className="liquid-glass-light min-h-[46px] inline-flex items-center gap-2.5 rounded-full px-7 py-3 text-sm sm:text-base font-sans font-semibold text-[#D6336C] shadow-xl hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
          >
            <span>Continue ♡</span>
            <ArrowRight className="w-4 h-4" />
          </MagneticButton>
        )}
      </div>
    </motion.section>
  );
}

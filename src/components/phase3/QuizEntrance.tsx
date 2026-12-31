"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { motion } from "framer-motion";
import { Sparkles, HelpCircle, Play, ArrowRight } from "lucide-react";
import { GlassHeart, GlassHeartFallback } from "@/components/GlassHeart";
import { MagneticButton } from "@/components/RomanticMicroInteractions";
import type { PerformanceTier, PointerOffset } from "@/types/universe";

function createQuizQuestionMarkGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.3, 0.34);
  shape.bezierCurveTo(-0.3, 0.66, -0.04, 0.82, 0.16, 0.82);
  shape.bezierCurveTo(0.4, 0.82, 0.54, 0.64, 0.54, 0.42);
  shape.bezierCurveTo(0.54, 0.2, 0.32, 0.08, 0.16, -0.05);
  shape.bezierCurveTo(0.08, -0.12, 0.08, -0.2, 0.08, -0.32);
  shape.lineTo(-0.08, -0.32);
  shape.bezierCurveTo(-0.08, -0.12, -0.04, 0, 0.08, 0.11);
  shape.bezierCurveTo(0.22, 0.23, 0.32, 0.3, 0.32, 0.44);
  shape.bezierCurveTo(0.32, 0.55, 0.23, 0.64, 0.12, 0.64);
  shape.bezierCurveTo(-0.04, 0.64, -0.12, 0.52, -0.14, 0.34);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    curveSegments: 18,
  });
  geo.center();
  return geo;
}

export interface QuizEntrance3DProps {
  pointer: PointerOffset;
  tier: PerformanceTier;
  reducedMotion: boolean;
}

export function QuizEntrance3D({
  pointer,
  tier,
  reducedMotion,
}: QuizEntrance3DProps) {
  const { viewport } = useThree();
  const orbitRef = useRef<THREE.Group>(null);
  const photoMorphRef = useRef<THREE.Group>(null);
  const qGeo = useMemo(() => createQuizQuestionMarkGeo(), []);

  useEffect(() => {
    return () => {
      qGeo.dispose();
    };
  }, [qGeo]);

  const orbitCount = tier === "high" ? 6 : tier === "balanced" ? 5 : 3;
  const cardCount = tier === "minimal" ? 2 : 4;
  const isCompact = viewport.width < 5 || viewport.height < 6.2;

  useFrame((state) => {
    const cam = state.camera;
    const elapsed = state.clock.elapsedTime;

    cam.position.x = THREE.MathUtils.lerp(
      cam.position.x,
      reducedMotion ? 0 : pointer.x * 0.28,
      0.06
    );
    cam.position.y = THREE.MathUtils.lerp(
      cam.position.y,
      0.15 + (reducedMotion ? 0 : -pointer.y * 0.2),
      0.06
    );
    cam.position.z = THREE.MathUtils.lerp(
      cam.position.z,
      isCompact ? 6.4 : 5.4,
      0.06
    );
    cam.lookAt(0, isCompact ? -0.25 : 0.1, 0);

    if (orbitRef.current && !reducedMotion) {
      orbitRef.current.children.forEach((child, idx) => {
        const angle = elapsed * 0.42 + (idx / orbitCount) * Math.PI * 2;
        const r = (isCompact ? 1.65 : 2.05) + (idx % 2) * 0.32;
        child.position.set(
          Math.cos(angle) * r,
          (isCompact ? 0.55 : 0.35) + Math.sin(elapsed * 0.9 + idx) * 0.28,
          Math.sin(angle) * r * 0.65
        );
        child.rotation.y = -angle;
      });
    }

    if (photoMorphRef.current && !reducedMotion) {
      photoMorphRef.current.children.forEach((child, idx) => {
        const cycle = (elapsed * 0.35 + idx * 0.22) % 1;
        const angle = idx * 1.3 + elapsed * 0.25;
        const r = THREE.MathUtils.lerp(3.8, 0.9, cycle);
        child.position.set(
          Math.cos(angle) * r,
          -0.6 + cycle * 1.4,
          Math.sin(angle) * r * 0.5 - 1.2
        );
        child.scale.setScalar(Math.max(0.05, 1 - cycle * 0.85));
        child.rotation.z = cycle * 0.8;
      });
    }
  });

  return (
    <group>
      {/* Floating translucent pink 3D heart */}
      <GlassHeart
        position={[0, isCompact ? 0.65 : 0.45, 0]}
        scale={isCompact ? 0.68 : 0.82}
        isMobile={isCompact}
        pointer={pointer}
        tier={tier}
        reducedMotion={reducedMotion}
        showRipples
      />

      {/* Orbiting animated 3D question marks */}
      <group ref={orbitRef}>
        {Array.from({ length: orbitCount }).map((_, idx) => (
          <group key={idx} scale={0.44}>
            <mesh geometry={qGeo}>
              <meshPhysicalMaterial
                color={idx % 2 === 0 ? "#FF699E" : "#E8C5A0"}
                emissive="#FFB7D5"
                emissiveIntensity={0.35}
                roughness={0.18}
                clearcoat={0.9}
              />
            </mesh>
            <mesh position={[0.02, -0.56, 0]}>
              <sphereGeometry args={[0.1, 12, 12]} />
              <meshPhysicalMaterial
                color="#FFF8FB"
                emissive="#FF699E"
                emissiveIntensity={0.4}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Floating Polaroids dissolving inward toward the glowing quiz heart */}
      <group ref={photoMorphRef}>
        {Array.from({ length: cardCount }).map((_, idx) => (
          <mesh key={idx}>
            <planeGeometry args={[0.56, 0.68]} />
            <meshBasicMaterial
              color={idx % 2 === 0 ? "#FFF8FB" : "#FFB7D5"}
              transparent
              opacity={0.5}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export interface QuizEntranceOverlayProps {
  webglSupported: boolean;
  onStartQuiz: () => void;
  onSkipToGift: () => void;
}

export function QuizEntranceOverlay({
  webglSupported,
  onStartQuiz,
  onSkipToGift,
}: QuizEntranceOverlayProps) {
  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.65 }}
      className="relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] select-none"
      aria-label="How Well Do You Know Us?"
    >
      {/* Reserved visual area for the 3D glass heart & orbiting question marks */}
      <div className="flex-1 min-h-[150px] sm:min-h-[210px] w-full flex items-center justify-center">
        {!webglSupported && (
          <div className="flex items-center justify-center relative">
            <GlassHeartFallback size={126} />
            <HelpCircle className="w-6 h-6 text-[#D6336C] absolute -top-1 -right-2 animate-bounce" />
          </div>
        )}
      </div>

      <div className="liquid-glass-light max-w-xl w-full rounded-[28px] p-5 sm:p-8 text-center shadow-2xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF8FB]/90 px-4 py-1.5 text-[11px] uppercase tracking-[0.24em] text-[#D6336C] font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-[#E8C5A0]" />
          <span>Phase 3 • Our Love Quiz</span>
        </div>

        <h2 className="mt-3 font-serif text-[clamp(1.5rem,5.5vw,2.25rem)] font-medium text-[#261327] leading-tight">
          Let&apos;s see how well my baby knows me!
        </h2>
        <p className="mt-2 font-serif italic text-[clamp(0.95rem,3.6vw,1.25rem)] text-[#D6336C]">
          No pressure, Guddu. Every answer is special to Akash.
        </p>

        <div className="mt-5 flex flex-col items-center gap-2.5">
          <MagneticButton
            type="button"
            onClick={onStartQuiz}
            className="liquid-glass-light min-h-[46px] inline-flex items-center gap-2.5 rounded-full px-8 py-3 text-sm sm:text-base font-sans font-semibold text-[#D6336C] shadow-[0_14px_38px_rgba(214,51,108,0.24)] hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-[#FF699E]/30" />
            <span>Start Quiz ♡</span>
          </MagneticButton>

          <button
            type="button"
            onClick={onSkipToGift}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-sans text-[#261327]/75 hover:text-[#D6336C] transition-colors cursor-pointer px-4"
          >
            <span>Skip to Virtual Gift</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </motion.section>
  );
}

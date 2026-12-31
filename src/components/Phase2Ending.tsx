"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { motion } from "framer-motion";
import { Sparkles, HelpCircle } from "lucide-react";
import type { QuotesContent } from "@/types/content";
import type { PerformanceTier, PointerOffset } from "@/types/universe";
import { createHeartGeometry } from "@/lib/three/heartGeometry";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

function createQuestionMarkGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.32, 0.36);
  shape.bezierCurveTo(-0.32, 0.68, -0.05, 0.85, 0.16, 0.85);
  shape.bezierCurveTo(0.42, 0.85, 0.56, 0.66, 0.56, 0.44);
  shape.bezierCurveTo(0.56, 0.22, 0.34, 0.1, 0.18, -0.04);
  shape.bezierCurveTo(0.1, -0.11, 0.1, -0.2, 0.1, -0.32);
  shape.lineTo(-0.08, -0.32);
  shape.bezierCurveTo(-0.08, -0.12, -0.04, 0.01, 0.08, 0.12);
  shape.bezierCurveTo(0.24, 0.25, 0.34, 0.32, 0.34, 0.45);
  shape.bezierCurveTo(0.34, 0.57, 0.25, 0.66, 0.12, 0.66);
  shape.bezierCurveTo(-0.04, 0.66, -0.12, 0.55, -0.14, 0.36);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    curveSegments: 20,
  });
  geo.center();
  return geo;
}

export interface Phase2Ending3DProps {
  pointer: PointerOffset;
  tier: PerformanceTier;
  reducedMotion: boolean;
}

export function Phase2Ending3D({
  pointer,
  tier,
  reducedMotion,
}: Phase2Ending3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const qMarkGeo = useMemo(() => createQuestionMarkGeometry(), []);
  const heartGeo = useMemo(
    () => createHeartGeometry({ curveSegments: 20, bevelSegments: 5, scale: 0.28 }),
    []
  );

  useEffect(() => {
    return () => {
      qMarkGeo.dispose();
      heartGeo.dispose();
    };
  }, [heartGeo, qMarkGeo]);

  const itemCount = tier === "high" ? 10 : tier === "balanced" ? 7 : 4;
  const items = useMemo(() => {
    return Array.from({ length: itemCount }).map((_, idx) => {
      const angle = (idx / itemCount) * Math.PI * 2;
      const radius = 2.2 + (idx % 3) * 0.65;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * 1.15,
        z: -0.6 - (idx % 3) * 0.9,
        isHeart: idx % 2 === 1,
        speed: 0.55 + (idx % 4) * 0.18,
      };
    });
  }, [itemCount]);

  useFrame((state) => {
    const cam = state.camera;
    const elapsed = state.clock.elapsedTime;
    cam.position.x = THREE.MathUtils.lerp(
      cam.position.x,
      reducedMotion ? 0 : pointer.x * 0.3,
      0.06
    );
    cam.position.y = THREE.MathUtils.lerp(
      cam.position.y,
      reducedMotion ? 0 : -pointer.y * 0.2,
      0.06
    );
    cam.position.z = THREE.MathUtils.lerp(cam.position.z, 5.4, 0.06);
    cam.lookAt(0, 0, 0);

    if (groupRef.current && !reducedMotion) {
      groupRef.current.children.forEach((child, idx) => {
        const spec = items[idx];
        if (!spec) return;
        child.position.y =
          spec.y + Math.sin(elapsed * spec.speed + idx) * 0.25;
        child.rotation.y = Math.sin(elapsed * 0.6 + idx) * 0.45;
      });
    }
  });

  return (
    <group ref={groupRef}>
      {items.map((spec, idx) => (
        <group key={idx} position={[spec.x, spec.y, spec.z]}>
          {spec.isHeart ? (
            <mesh geometry={heartGeo}>
              <meshPhysicalMaterial
                color="#FFB7D5"
                emissive="#FF699E"
                emissiveIntensity={0.48}
                roughness={0.14}
                clearcoat={0.9}
              />
            </mesh>
          ) : (
            <group scale={0.62}>
              <mesh geometry={qMarkGeo}>
                <meshPhysicalMaterial
                  color="#FF699E"
                  emissive="#FFB7D5"
                  emissiveIntensity={0.35}
                  roughness={0.18}
                  clearcoat={0.9}
                />
              </mesh>
              <mesh position={[0.02, -0.58, 0]}>
                <sphereGeometry args={[0.12, 14, 14]} />
                <meshPhysicalMaterial
                  color="#E8C5A0"
                  emissive="#E8C5A0"
                  emissiveIntensity={0.35}
                  metalness={0.5}
                  roughness={0.2}
                />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

export interface Phase2EndingOverlayProps {
  quotes: QuotesContent;
  onPlayQuiz: () => void;
}

export function Phase2EndingOverlay({
  quotes,
  onPlayQuiz,
}: Phase2EndingOverlayProps) {
  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.75 }}
      className="relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-center px-4 sm:px-6 py-4 text-center pb-[max(1.25rem,env(safe-area-inset-bottom))] select-none"
      aria-label="Ready for Our Couple Quiz"
    >
      <div className="liquid-glass-light max-w-xl w-full rounded-[28px] px-6 py-8 sm:px-11 sm:py-12 shadow-2xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF8FB]/90 px-4 py-1.5 text-[11px] uppercase tracking-[0.24em] text-[#D6336C] font-semibold">
          <HelpCircle className="w-3.5 h-3.5 text-[#E8C5A0]" />
          <span>Next Up • Phase 3</span>
        </div>

        <h2 className="mt-4 font-serif text-[clamp(1.45rem,5.5vw,2.25rem)] font-medium text-[#261327] leading-snug">
          {quotes.phase2EndingTitle}
        </h2>
        <p className="mt-3 font-serif italic text-[clamp(1rem,4vw,1.35rem)] text-[#D6336C]">
          {quotes.phase2EndingSubtitle}
        </p>

        <div className="mt-7">
          <MagneticButton
            type="button"
            onClick={onPlayQuiz}
            className="liquid-glass-light min-h-[46px] inline-flex items-center gap-2.5 rounded-full px-8 py-3.5 text-sm sm:text-base font-sans font-semibold text-[#D6336C] shadow-[0_14px_38px_rgba(214,51,108,0.24)] hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#E8C5A0]" />
            <span>{quotes.phase2EndingCta}</span>
          </MagneticButton>
        </div>
      </div>
    </motion.section>
  );
}

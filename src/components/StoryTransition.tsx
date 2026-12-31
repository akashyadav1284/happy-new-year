"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { motion } from "framer-motion";
import type { MemoryPhoto, QuotesContent } from "@/types/content";
import type { PerformanceTier } from "@/types/universe";

export interface StoryTransition3DProps {
  progress: number; // 0..1
  memories: MemoryPhoto[];
  tier?: PerformanceTier;
  reducedMotion?: boolean;
}

/**
 * 3D tunnel of glowing memory rings and floating translucent photo silhouettes
 * bridged from the dissolving hero heart into the pastel-pink memory universe.
 */
export function StoryTransition3D({
  progress,
  memories,
  tier = "balanced",
  reducedMotion = false,
}: StoryTransition3DProps) {
  const ringsRef = useRef<THREE.Group>(null);
  const framesRef = useRef<THREE.Group>(null);

  const ringCount = tier === "high" ? 11 : tier === "balanced" ? 7 : 4;
  const frameCount = Math.min(memories.length, tier === "minimal" ? 4 : 6);

  const frameLayout = useMemo(() => {
    return Array.from({ length: frameCount }).map((_, idx) => {
      const angle = (idx / Math.max(1, frameCount)) * Math.PI * 2 + 0.4;
      const radius = 1.65 + (idx % 2) * 0.45;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius * 0.72,
        z: -1.5 - idx * 1.45,
        rotZ: (idx % 2 === 0 ? 1 : -1) * 0.14,
      };
    });
  }, [frameCount]);

  useFrame((state) => {
    const cam = state.camera;
    const elapsed = state.clock.elapsedTime;

    const travel = Math.pow(progress, 1.35);
    cam.position.z = THREE.MathUtils.lerp(5.1, -6.4, travel);
    cam.position.x = THREE.MathUtils.lerp(cam.position.x, 0, 0.1);
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, 0, 0.1);

    if (cam instanceof THREE.PerspectiveCamera && !reducedMotion) {
      cam.fov = 46 + Math.sin(travel * Math.PI) * 14;
      cam.updateProjectionMatrix();
    }

    if (ringsRef.current) {
      ringsRef.current.children.forEach((child, idx) => {
        const mesh = child as THREE.Mesh;
        mesh.rotation.z = elapsed * (idx % 2 === 0 ? 0.35 : -0.35);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        const fade = Math.sin(Math.min(1, progress) * Math.PI);
        mat.opacity = fade * 0.48;
      });
    }

    if (framesRef.current) {
      framesRef.current.children.forEach((child, idx) => {
        const group = child as THREE.Group;
        const layout = frameLayout[idx];
        if (!layout) return;
        group.position.z = layout.z + progress * 7.8;
        group.rotation.y = Math.sin(elapsed * 0.9 + idx) * 0.2;
      });
    }
  });

  return (
    <group>
      <group ref={ringsRef}>
        {Array.from({ length: ringCount }).map((_, idx) => (
          <mesh key={idx} position={[0, 0, -0.8 - idx * 1.15]}>
            <torusGeometry args={[1.4 + idx * 0.14, 0.02, 12, 64]} />
            <meshBasicMaterial
              color={idx % 2 === 0 ? "#FF699E" : "#E8C5A0"}
              transparent
              opacity={0.4}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
      </group>

      <group ref={framesRef}>
        {frameLayout.map((item, idx) => (
          <group
            key={idx}
            position={[item.x, item.y, item.z]}
            rotation={[0, 0, item.rotZ]}
          >
            <mesh>
              <planeGeometry args={[0.92, 1.12]} />
              <meshPhysicalMaterial
                color="#FFF8FB"
                emissive="#FFB7D5"
                emissiveIntensity={0.42}
                roughness={0.22}
                transparent
                opacity={0.86}
              />
            </mesh>
            <mesh position={[0, 0.07, 0.01]}>
              <planeGeometry args={[0.76, 0.78]} />
              <meshBasicMaterial
                color={idx % 2 === 0 ? "#FF699E" : "#E8C5A0"}
                transparent
                opacity={0.42}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export interface StoryTransitionOverlayProps {
  quotes: QuotesContent;
  progress: number;
  onSkip: () => void;
}

export function StoryTransitionOverlay({
  quotes,
  progress,
  onSkip,
}: StoryTransitionOverlayProps) {
  const bloomOpacity =
    progress > 0.76 ? Math.sin(((progress - 0.76) / 0.24) * Math.PI) * 0.75 : 0;

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-center px-5 py-6 text-center safe-inset-padding select-none"
      aria-label="Entering Our Memories"
    >
      <div className="liquid-glass-light max-w-xl w-full rounded-[28px] px-6 py-7 sm:px-10 sm:py-10 shadow-2xl">
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75 }}
          className="font-serif text-[clamp(1.5rem,5.5vw,2.25rem)] font-medium text-[#261327]"
        >
          {quotes.storyTransitionHeading}
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.3 }}
          className="mt-3 font-serif italic text-[clamp(0.95rem,3.6vw,1.25rem)] text-[#D6336C]"
        >
          {quotes.storyTransitionSubtitle}
        </motion.p>
      </div>

      <button
        type="button"
        onClick={onSkip}
        className="mt-6 min-h-[44px] liquid-glass-light rounded-full px-5 py-2 text-xs sm:text-sm font-sans font-semibold text-[#D6336C] hover:scale-[1.03] cursor-pointer"
      >
        Continue →
      </button>

      <div
        className="pointer-events-none fixed inset-0 bg-[#FFF8FB]"
        style={{ opacity: bloomOpacity }}
        aria-hidden="true"
      />
    </motion.section>
  );
}

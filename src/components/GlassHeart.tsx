"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { createHeartGeometry } from "@/lib/three/heartGeometry";
import type { PerformanceTier, PointerOffset } from "@/types/universe";

export interface GlassHeartProps {
  /** Hold progress 0..1 accelerates heartbeat & intensifies inner glow */
  holdProgress?: number;
  /** Overall scale multiplier (e.g. hero vs loading) */
  scale?: number;
  /** World position */
  position?: [number, number, number];
  /** Pointer parallax offset (-1..1) */
  pointer?: PointerOffset;
  /** Device performance tier */
  tier?: PerformanceTier;
  /** Respect prefers-reduced-motion */
  reducedMotion?: boolean;
  /** Whether to show expanding light ripples around the heart */
  showRipples?: boolean;
  /** Disable multi-pass refraction on mobile viewports for smooth 60fps */
  isMobile?: boolean;
  /** Fade/burst state during portal transition */
  burstScale?: number;
  /** Opacity multiplier (0..1) */
  visibility?: number;
}

/**
 * Realistic double-beat cardiac pulse curve ("lub-dub") returning 0..1.
 */
function cardiacPulse(phase: number): number {
  const lub = Math.exp(-Math.pow((phase - 0.14) / 0.065, 2));
  const dub = 0.68 * Math.exp(-Math.pow((phase - 0.31) / 0.065, 2));
  return Math.min(1, lub + dub);
}

export function GlassHeart({
  holdProgress = 0,
  scale = 1,
  position = [0, 0, 0],
  pointer = { x: 0, y: 0 },
  tier = "balanced",
  reducedMotion = false,
  showRipples = true,
  isMobile = false,
  burstScale = 1,
  visibility = 1,
}: GlassHeartProps) {
  const { viewport } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const outerMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const rippleRefs = useRef<Array<THREE.Mesh | null>>([null, null, null]);
  const beatPhaseRef = useRef(0);

  const heartGeometry = useMemo(() => {
    return createHeartGeometry({
      curveSegments: tier === "high" ? 36 : tier === "balanced" ? 26 : 18,
      bevelSegments: tier === "high" ? 10 : tier === "balanced" ? 7 : 5,
    });
  }, [tier]);

  const rippleGeometry = useMemo(
    () => new THREE.RingGeometry(1.18, 1.24, 48),
    []
  );

  useEffect(() => {
    return () => {
      heartGeometry.dispose();
      rippleGeometry.dispose();
    };
  }, [heartGeometry, rippleGeometry]);

  // Keep heart comfortably 75-85% of available narrow/short viewport region
  const boundedScale = Math.min(
    scale,
    Math.max(0.46, Math.min(viewport.width * 0.25, viewport.height * 0.2))
  );
  const useTransmissionPass = tier === "high" && !isMobile;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const group = groupRef.current;
    if (!group) return;

    // Heartbeat accelerates smoothly from ~66 BPM to ~144 BPM while holding
    const bpm = 66 + holdProgress * 78;
    const beatsPerSec = bpm / 60;
    if (!reducedMotion) {
      beatPhaseRef.current = (beatPhaseRef.current + dt * beatsPerSec) % 1;
    }

    const pulse = reducedMotion ? 0.15 : cardiacPulse(beatPhaseRef.current);
    const beatScale = 1 + pulse * (0.055 + holdProgress * 0.065);
    const targetScale = boundedScale * beatScale * burstScale;

    group.scale.setScalar(
      THREE.MathUtils.lerp(group.scale.x, targetScale, 0.18)
    );

    // Subtle floating + continuous slow 3D rotation + cursor/touch tilt
    const elapsed = state.clock.elapsedTime;
    const floatY = reducedMotion ? 0 : Math.sin(elapsed * 1.15) * 0.08;
    group.position.set(position[0], position[1] + floatY, position[2]);

    const autoRotY = reducedMotion ? 0.18 : Math.sin(elapsed * 0.42) * 0.34;
    const targetRotY = autoRotY + pointer.x * 0.48;
    const targetRotX = -pointer.y * 0.32 + Math.cos(elapsed * 0.5) * 0.05;

    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, targetRotY, 0.08);
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, targetRotX, 0.08);

    // Brighten inner core and outer refraction during heartbeat & hold
    if (coreMatRef.current) {
      coreMatRef.current.emissiveIntensity =
        (0.95 + pulse * 0.9 + holdProgress * 2.1) * visibility;
      coreMatRef.current.opacity = 0.85 * visibility;
    }

    if (outerMatRef.current) {
      const baseOpacity = useTransmissionPass
        ? 0.96
        : tier === "balanced"
        ? 0.76
        : 0.84;
      outerMatRef.current.opacity = baseOpacity * visibility;
      outerMatRef.current.emissiveIntensity =
        (0.16 + pulse * 0.25 + holdProgress * 0.95) * visibility;
    }

    // Expanding light ripples
    if (showRipples && !reducedMotion) {
      rippleRefs.current.forEach((mesh, index) => {
        if (!mesh) return;
        const offsetPhase = (elapsed * (0.38 + holdProgress * 0.4) + index / 3) % 1;
        const rippleScale = 0.88 + offsetPhase * (1.85 + holdProgress * 0.5);
        mesh.scale.setScalar(rippleScale);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity =
          Math.pow(1 - offsetPhase, 1.8) *
          (0.28 + holdProgress * 0.35) *
          visibility;
      });
    }
  });

  if (visibility <= 0.01) return null;

  return (
    <group ref={groupRef} position={position}>
      {/* Outer translucent liquid-glass heart (multi-pass transmission desktop-only) */}
      <mesh geometry={heartGeometry} renderOrder={2}>
        {useTransmissionPass ? (
          <meshPhysicalMaterial
            ref={outerMatRef}
            color="#FFD9E8"
            emissive="#FF699E"
            emissiveIntensity={0.18}
            roughness={0.07}
            metalness={0.02}
            transmission={0.82}
            thickness={1.45}
            ior={1.48}
            attenuationColor="#FF699E"
            attenuationDistance={1.55}
            clearcoat={1}
            clearcoatRoughness={0.05}
            iridescence={0.6}
            iridescenceIOR={1.32}
            sheen={0.55}
            sheenColor="#FFE4EF"
            envMapIntensity={1.65}
            transparent
            opacity={0.96}
          />
        ) : (
          <meshPhysicalMaterial
            ref={outerMatRef}
            color="#FFD1E4"
            emissive="#FF699E"
            emissiveIntensity={0.22}
            roughness={0.08}
            metalness={0.06}
            clearcoat={1}
            clearcoatRoughness={0.06}
            iridescence={0.65}
            iridescenceIOR={1.34}
            sheen={0.6}
            sheenColor="#FFF8FB"
            envMapIntensity={1.8}
            transparent
            opacity={tier === "balanced" ? 0.74 : 0.82}
          />
        )}
      </mesh>

      {/* Luminous inner rose-gold core */}
      <mesh geometry={heartGeometry} scale={0.54} renderOrder={1}>
        <meshStandardMaterial
          ref={coreMatRef}
          color="#FF699E"
          emissive="#FF699E"
          emissiveIntensity={1.1}
          roughness={0.25}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Expanding concentric light ripples */}
      {showRipples &&
        !reducedMotion &&
        [0, 1, 2].map((idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              rippleRefs.current[idx] = el;
            }}
            geometry={rippleGeometry}
            position={[0, 0, -0.35]}
          >
            <meshBasicMaterial
              color={idx % 2 === 0 ? "#FFB7D5" : "#E8C5A0"}
              transparent
              opacity={0.22}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
    </group>
  );
}

/**
 * Graceful non-WebGL / reduced-motion liquid-glass heart fallback.
 */
export function GlassHeartFallback({
  holdProgress = 0,
  size = 152,
}: {
  holdProgress?: number;
  size?: number;
}) {
  const scale = 1 + holdProgress * 0.14;
  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 rounded-full border border-[#FFB7D5]/30"
        style={{ animation: "rippleExpand 3s ease-out infinite" }}
      />
      <div
        className="absolute inset-0 rounded-full border border-[#E8C5A0]/25"
        style={{ animation: "rippleExpand 3s ease-out 1.4s infinite" }}
      />
      <svg
        viewBox="0 0 120 110"
        className="w-4/5 h-4/5 drop-shadow-[0_0_28px_rgba(255,105,158,0.65)] transition-transform duration-200"
        style={{ transform: `scale(${scale})` }}
      >
        <defs>
          <radialGradient id="glassHeartGrad" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#FFF8FB" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#FFB7D5" stopOpacity="0.88" />
            <stop offset="78%" stopColor="#FF699E" stopOpacity="0.84" />
            <stop offset="100%" stopColor="#D6336C" stopOpacity="0.92" />
          </radialGradient>
        </defs>
        <path
          d="M60 100 C60 100 10 68 10 34 C10 15 26 4 42 4 C51 4 57 9 60 16 C63 9 69 4 78 4 C94 4 110 15 110 34 C110 68 60 100 60 100 Z"
          fill="url(#glassHeartGrad)"
          stroke="rgba(255,248,251,0.75)"
          strokeWidth="2"
        />
        <ellipse
          cx="38"
          cy="26"
          rx="12"
          ry="6"
          transform="rotate(-28 38 26)"
          fill="rgba(255,255,255,0.55)"
        />
      </svg>
    </div>
  );
}

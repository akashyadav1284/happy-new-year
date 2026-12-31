"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ExperienceStage, PointerOffset } from "@/types/universe";

const AURORA_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURORA_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uFantasyMix; // 0 = Midnight Plum night, 1 = Bright Romantic Pink world

  void main() {
    vec2 uv = vUv;
    vec3 nightBottom = vec3(0.149, 0.075, 0.153); // #261327 Midnight Plum
    vec3 nightTop = vec3(0.075, 0.035, 0.095);
    vec3 dayBottom = vec3(0.996, 0.894, 0.937);   // #FFE4EF Blush Pink
    vec3 dayTop = vec3(0.998, 0.718, 0.835);      // #FFB7D5 Cotton Pink

    vec3 baseNight = mix(nightBottom, nightTop, smoothstep(0.0, 1.0, uv.y));
    vec3 baseDay = mix(dayBottom, dayTop, smoothstep(0.0, 1.0, uv.y));
    vec3 col = mix(baseNight, baseDay, uFantasyMix);

    // Lightweight GPU-friendly trigonometric aurora ribbons (zero FBM per-pixel loops)
    float wave1 = sin(uv.x * 4.2 + uTime * 0.25 + sin(uv.y * 3.1 - uTime * 0.14));
    float wave2 = cos(uv.x * 5.4 - uTime * 0.18 + uv.y * 2.8);
    float ribbon = smoothstep(-0.2, 0.95, wave1 * 0.55 + wave2 * 0.45) * smoothstep(0.12, 0.88, uv.y);

    vec3 auroraRose = vec3(1.0, 0.412, 0.620);    // #FF699E
    vec3 auroraGold = vec3(0.91, 0.773, 0.627);   // #E8C5A0
    vec3 auroraPlum = vec3(0.45, 0.18, 0.48);

    vec3 auroraColor = mix(auroraPlum, auroraRose, 0.5 + 0.5 * wave1);
    auroraColor = mix(auroraColor, auroraGold, smoothstep(0.35, 0.95, wave2) * 0.48);

    col += auroraColor * ribbon * mix(0.48, 0.3, uFantasyMix);

    // Soft glowing horizon bloom
    float horizon = exp(-pow((uv.y - 0.32) * 3.2, 2.0));
    col += vec3(1.0, 0.72, 0.84) * horizon * mix(0.14, 0.24, uFantasyMix);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export interface BackgroundEffects3DProps {
  fantasyMix: number; // 0..1
  reducedMotion?: boolean;
}

export function BackgroundEffects3D({
  fantasyMix,
  reducedMotion = false,
}: BackgroundEffects3DProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uFantasyMix: { value: fantasyMix },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame((state) => {
    if (!matRef.current) return;
    if (!reducedMotion) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
    matRef.current.uniforms.uFantasyMix.value = THREE.MathUtils.lerp(
      matRef.current.uniforms.uFantasyMix.value,
      fantasyMix,
      0.06
    );
  });

  return (
    <mesh position={[0, 0, -18]} scale={[42, 26, 1]}>
      <planeGeometry args={[1, 1, 1, 1]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={AURORA_VERTEX}
        fragmentShader={AURORA_FRAGMENT}
        uniforms={uniforms}
        depthWrite={false}
      />
    </mesh>
  );
}

export interface BackgroundEffectsProps {
  stage: ExperienceStage;
  isBrightWorld: boolean;
  petalCount: number;
  pointer: PointerOffset;
  reducedMotion: boolean;
  webglSupported: boolean;
}

/**
 * DOM/CSS atmospheric layer:
 * - Non-WebGL aurora gradient fallback
 * - Floating rose petals (hero & celebratory fantasy world)
 * - Tiny sparkling stars
 * - Subtle animated film grain overlay
 */
export function BackgroundEffects({
  stage,
  isBrightWorld,
  petalCount,
  pointer,
  reducedMotion,
  webglSupported,
}: BackgroundEffectsProps) {
  const petals = useMemo(() => {
    return Array.from({ length: petalCount }).map((_, idx) => {
      const left = ((idx * 37 + 11) % 94) + 3;
      const delay = ((idx * 1.37) % 10).toFixed(2);
      const duration = (11 + (idx % 6) * 1.9).toFixed(2);
      const size = 12 + (idx % 4) * 5;
      const driftX = (idx % 2 === 0 ? 1 : -1) * (24 + (idx % 5) * 14);
      const rot = (idx % 2 === 0 ? 1 : -1) * (180 + (idx % 4) * 55);
      return { idx, left, delay, duration, size, driftX, rot };
    });
  }, [petalCount]);

  const stars = useMemo(() => {
    const count = reducedMotion ? 8 : 12;
    return Array.from({ length: count }).map((_, idx) => ({
      idx,
      left: ((idx * 53 + 7) % 96) + 2,
      top: ((idx * 29 + 5) % 90) + 4,
      size: idx % 3 === 0 ? 3 : 2,
      delay: ((idx * 0.43) % 4).toFixed(2),
      duration: (2.8 + (idx % 4) * 0.9).toFixed(2),
    }));
  }, [reducedMotion]);

  const showPetals =
    !reducedMotion &&
    petalCount > 0 &&
    (stage === "hero" ||
      stage === "memories-gallery" ||
      stage === "love-letter" ||
      stage === "phase2-ending" ||
      stage === "gift-box" ||
      isBrightWorld);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {/* Non-WebGL or atmospheric aurora fallback backdrop */}
      {!webglSupported && (
        <div
          className="absolute inset-0 transition-colors duration-1000"
          style={{
            background: isBrightWorld
              ? "radial-gradient(circle at 25% 20%, rgba(255,183,213,0.9), transparent 55%), radial-gradient(circle at 75% 75%, rgba(255,105,158,0.45), transparent 60%), linear-gradient(160deg, #FFF8FB 0%, #FFE4EF 52%, #FFB7D5 100%)"
              : "radial-gradient(circle at 30% 25%, rgba(255,105,158,0.28), transparent 52%), radial-gradient(circle at 75% 70%, rgba(232,197,160,0.16), transparent 55%), linear-gradient(165deg, #1b0c1c 0%, #261327 55%, #3c1836 100%)",
          }}
        />
      )}

      {/* Lightweight radial-gradient aura glows (zero heavy CSS blur() filters) */}
      <div
        className="absolute -inset-12 transition-transform duration-700 ease-out opacity-65"
        style={{
          transform: reducedMotion
            ? "none"
            : `translate3d(${pointer.x * 12}px, ${pointer.y * 10}px, 0)`,
        }}
      >
        <div
          className="animate-aurora absolute left-[4%] top-[8%] h-[48vmax] w-[48vmax] rounded-full"
          style={{
            background: isBrightWorld
              ? "radial-gradient(circle, rgba(255,105,158,0.22) 0%, transparent 68%)"
              : "radial-gradient(circle, rgba(255,105,158,0.16) 0%, transparent 68%)",
          }}
        />
        <div
          className="animate-aurora absolute right-[4%] bottom-[8%] h-[44vmax] w-[44vmax] rounded-full"
          style={{
            background: isBrightWorld
              ? "radial-gradient(circle, rgba(232,197,160,0.26) 0%, transparent 68%)"
              : "radial-gradient(circle, rgba(232,197,160,0.12) 0%, transparent 68%)",
            animationDelay: "-4s",
          }}
        />
      </div>

      {/* Tiny sparkling stars */}
      <div className="absolute inset-0">
        {stars.map((star) => (
          <span
            key={star.idx}
            className="absolute rounded-full"
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: star.size,
              height: star.size,
              backgroundColor:
                star.idx % 4 === 0 ? "#E8C5A0" : "#FFF8FB",
              boxShadow: "0 0 8px rgba(255, 248, 251, 0.8)",
              opacity: isBrightWorld ? 0.55 : 0.75,
              animation: reducedMotion
                ? undefined
                : `starTwinkle ${star.duration}s ease-in-out ${star.delay}s infinite`,
            }}
          />
        ))}
      </div>

      {/* Floating rose petals */}
      {showPetals && (
        <div className="absolute inset-0">
          {petals.map((petal) => (
            <svg
              key={petal.idx}
              viewBox="0 0 24 24"
              className="absolute -top-8"
              style={
                {
                  left: `${petal.left}%`,
                  width: petal.size,
                  height: petal.size,
                  "--drift-x": `${petal.driftX}px`,
                  "--drift-rot": `${petal.rot}deg`,
                  animation: `petalDrift ${petal.duration}s linear ${petal.delay}s infinite`,
                } as React.CSSProperties
              }
            >
              <path
                d="M12 2 C17 5 20 11 18 17 C16 21 11 22 7 19 C4 16 4 9 8 5 C9.5 3.5 11 2.5 12 2 Z"
                fill={petal.idx % 3 === 0 ? "#FFB7D5" : petal.idx % 3 === 1 ? "#FF699E" : "#FFE4EF"}
                fillOpacity="0.72"
              />
            </svg>
          ))}
        </div>
      )}

      {/* Subtle static film grain (no GPU-thrashing transform loop) */}
      <div className="film-grain absolute inset-0 opacity-[0.025] mix-blend-overlay" />
    </div>
  );
}

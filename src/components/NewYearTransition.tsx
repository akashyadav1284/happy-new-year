"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ArrowRight } from "lucide-react";
import { UNIVERSE_CONFIG } from "@/config/universe.config";
import {
  createDigitGeometry,
  sampleGeometrySurfacePoints,
} from "@/lib/three/digitGeometry";
import { Fireworks3D } from "@/components/Fireworks";
import { Countdown } from "@/components/Countdown";
import type { NewYearPhase, PerformanceTier, PointerOffset } from "@/types/universe";

const MORPH_VERTEX = /* glsl */ `
  attribute float aScale;
  attribute vec3 aColor;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uPixelRatio;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aScale * uPixelRatio * (175.0 / max(1.4, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const MORPH_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = smoothstep(0.5, 0.03, d);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

export interface NewYearTransition3DProps {
  phase: NewYearPhase;
  morphProgress: number; // 0 = solid 6, 0..1 = crack & swirl into 7, 1 = solid 7
  approachProgress: number; // 0..1 camera slow approach toward 2026
  pointer: PointerOffset;
  tier: PerformanceTier;
  reducedMotion: boolean;
}

export function NewYearTransition3D({
  phase,
  morphProgress,
  approachProgress,
  pointer,
  tier,
  reducedMotion,
}: NewYearTransition3DProps) {
  const { gl, viewport } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const digit6Ref = useRef<THREE.Mesh>(null);
  const digit7Ref = useRef<THREE.Mesh>(null);
  const morphPointsRef = useRef<THREE.Points>(null);

  const morphCount = tier === "high" ? 680 : tier === "balanced" ? 380 : 180;

  const geometries = useMemo(() => {
    const segs = tier === "minimal" ? 16 : 24;
    const bev = tier === "minimal" ? 4 : 6;
    const g2 = createDigitGeometry("2", { curveSegments: segs, bevelSegments: bev });
    const g0 = createDigitGeometry("0", { curveSegments: segs, bevelSegments: bev });
    const g6 = createDigitGeometry("6", { curveSegments: segs, bevelSegments: bev });
    const g7 = createDigitGeometry("7", { curveSegments: segs, bevelSegments: bev });
    return { g2, g0, g6, g7 };
  }, [tier]);

  useEffect(() => {
    return () => {
      geometries.g2.dispose();
      geometries.g0.dispose();
      geometries.g6.dispose();
      geometries.g7.dispose();
    };
  }, [geometries]);

  const morphData = useMemo(() => {
    const startPts = sampleGeometrySurfacePoints(geometries.g6, morphCount);
    const endPts = sampleGeometrySurfacePoints(geometries.g7, morphCount);
    const positions = new Float32Array(morphCount * 3);
    const colors = new Float32Array(morphCount * 3);
    const scales = new Float32Array(morphCount);
    const alphas = new Float32Array(morphCount);
    const swirlSeeds = new Float32Array(morphCount * 3);

    const palette = [
      new THREE.Color("#FFF8FB"),
      new THREE.Color("#FFB7D5"),
      new THREE.Color("#FF699E"),
      new THREE.Color("#E8C5A0"),
    ];

    let seed = 672027;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < morphCount; i++) {
      positions[i * 3] = startPts[i * 3];
      positions[i * 3 + 1] = startPts[i * 3 + 1];
      positions[i * 3 + 2] = startPts[i * 3 + 2];

      swirlSeeds[i * 3] = rand() * Math.PI * 2; // swirl angle
      swirlSeeds[i * 3 + 1] = 0.65 + rand() * 1.45; // swirl radius
      swirlSeeds[i * 3 + 2] = rand() * 0.25; // stagger delay

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      scales[i] = 0.65 + rand() * 1.15;
      alphas[i] = 0;
    }

    return { startPts, endPts, positions, colors, scales, alphas, swirlSeeds };
  }, [geometries.g6, geometries.g7, morphCount]);

  const uniforms = useMemo(
    () => ({
      uPixelRatio: {
        value: Math.min(gl.getPixelRatio(), 1.5),
      },
    }),
    [gl]
  );

  // Responsive scale considering BOTH viewport width and height so "2026"/"2027" never clips on short/narrow phones
  const responsiveScale = Math.min(
    1.0,
    Math.max(0.42, Math.min(viewport.width / 7.1, viewport.height / 7.6))
  );
  const isCelebrating = phase === "celebrating-2027";

  useFrame((state) => {
    const elapsed = state.clock.elapsedTime;
    const cam = state.camera;

    // Gentle camera approach toward 2026
    const targetZ = THREE.MathUtils.lerp(8.2, 6.2, approachProgress);
    cam.position.z = THREE.MathUtils.lerp(cam.position.z, targetZ, 0.06);
    cam.position.x = THREE.MathUtils.lerp(cam.position.x, pointer.x * 0.45, 0.06);
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, 0.25 + pointer.y * 0.25, 0.06);

    if (cam instanceof THREE.PerspectiveCamera) {
      cam.fov = THREE.MathUtils.lerp(cam.fov, 46, 0.08);
      cam.updateProjectionMatrix();
    }

    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        pointer.x * 0.14 + Math.sin(elapsed * 0.35) * 0.04,
        0.06
      );
      groupRef.current.position.y =
        (viewport.width < 4.5 ? 0.42 : 0.35) +
        (reducedMotion ? 0 : Math.sin(elapsed * 0.9) * 0.05);
    }

    // Digit 6 crack shake -> fade out
    if (digit6Ref.current) {
      const visible6 = morphProgress < 0.35;
      digit6Ref.current.visible = visible6;
      if (visible6) {
        const crackPhase = Math.min(1, morphProgress / 0.3);
        const jitter =
          morphProgress > 0.01 && !reducedMotion
            ? Math.sin(elapsed * 48) * 0.045 * crackPhase
            : 0;
        digit6Ref.current.position.set(2.34 + jitter, jitter * 0.6, 0);
        const mat = digit6Ref.current.material as THREE.MeshPhysicalMaterial;
        mat.opacity = 1 - crackPhase;
        mat.emissiveIntensity = 0.28 + crackPhase * 2.2;
      }
    }

    // Digit 7 materialize & glow
    if (digit7Ref.current) {
      const appear7 = THREE.MathUtils.smoothstep(morphProgress, 0.68, 1.0);
      digit7Ref.current.visible = appear7 > 0.01;
      if (appear7 > 0.01) {
        const mat = digit7Ref.current.material as THREE.MeshPhysicalMaterial;
        mat.opacity = appear7;
        mat.emissiveIntensity = 0.45 + Math.sin(elapsed * 2.4) * 0.18 + (isCelebrating ? 0.25 : 0);
        digit7Ref.current.scale.setScalar(0.92 + appear7 * 0.08);
      }
    }

    // Morph particles swirling from "6" -> "7"
    if (morphPointsRef.current) {
      const activeMorph = morphProgress > 0.02 && morphProgress < 0.99;
      morphPointsRef.current.visible = activeMorph;
      if (activeMorph) {
        const posAttr = morphPointsRef.current.geometry.getAttribute(
          "position"
        ) as THREE.BufferAttribute;
        const alphaAttr = morphPointsRef.current.geometry.getAttribute(
          "aAlpha"
        ) as THREE.BufferAttribute;
        const posArr = posAttr.array as Float32Array;
        const alphaArr = alphaAttr.array as Float32Array;

        for (let i = 0; i < morphCount; i++) {
          const delay = morphData.swirlSeeds[i * 3 + 2];
          const localT = THREE.MathUtils.clamp(
            (morphProgress - delay * 0.45) / (1 - delay * 0.45),
            0,
            1
          );

          const smoothT = localT * localT * (3 - 2 * localT);
          const swirlEnvelope = Math.sin(localT * Math.PI);
          const angle =
            morphData.swirlSeeds[i * 3] + localT * Math.PI * 3.4;
          const radius = morphData.swirlSeeds[i * 3 + 1] * swirlEnvelope;

          posArr[i * 3] =
            THREE.MathUtils.lerp(
              morphData.startPts[i * 3],
              morphData.endPts[i * 3],
              smoothT
            ) +
            Math.cos(angle) * radius;

          posArr[i * 3 + 1] =
            THREE.MathUtils.lerp(
              morphData.startPts[i * 3 + 1],
              morphData.endPts[i * 3 + 1],
              smoothT
            ) +
            Math.sin(angle * 0.85) * radius * 0.75;

          posArr[i * 3 + 2] =
            THREE.MathUtils.lerp(
              morphData.startPts[i * 3 + 2],
              morphData.endPts[i * 3 + 2],
              smoothT
            ) +
            Math.sin(angle) * radius * 0.9;

          alphaArr[i] = Math.sin(Math.min(1, localT) * Math.PI) * 0.95;
        }
        posAttr.needsUpdate = true;
        alphaAttr.needsUpdate = true;
      }
    }
  });

  const sharedDigitMatProps = {
    color: isCelebrating ? "#FFE4EF" : "#FFB7D5",
    emissive: isCelebrating ? "#E8C5A0" : "#FF699E",
    emissiveIntensity: isCelebrating ? 0.42 : 0.24,
    roughness: 0.12,
    metalness: 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    iridescence: 0.55,
    envMapIntensity: 1.5,
    transparent: true,
  };

  return (
    <group>
      {/* Volumetric-looking light cone behind the numbers */}
      <mesh position={[0, 1.4, -3.5]} rotation={[0, 0, 0]}>
        <coneGeometry args={[4.6, 8.5, 32, 1, true]} />
        <meshBasicMaterial
          color={isCelebrating ? "#FFB7D5" : "#FF699E"}
          transparent
          opacity={isCelebrating ? 0.16 : 0.09}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Soft drifting clouds */}
      <group position={[0, 2.2, -6]}>
        {[-3.2, 0.2, 3.4].map((xPos, i) => (
          <mesh key={i} position={[xPos, (i % 2) * 0.6, -i * 0.8]}>
            <sphereGeometry args={[1.4 + i * 0.2, 16, 16]} />
            <meshBasicMaterial
              color={isCelebrating ? "#FFF8FB" : "#FFB7D5"}
              transparent
              opacity={isCelebrating ? 0.14 : 0.06}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Main 2026 / 2027 3D Numbers Sculpture */}
      <group ref={groupRef} scale={responsiveScale}>
        <mesh geometry={geometries.g2} position={[-2.34, 0, 0]}>
          <meshPhysicalMaterial {...sharedDigitMatProps} />
        </mesh>
        <mesh geometry={geometries.g0} position={[-0.78, 0, 0]}>
          <meshPhysicalMaterial {...sharedDigitMatProps} />
        </mesh>
        <mesh geometry={geometries.g2} position={[0.78, 0, 0]}>
          <meshPhysicalMaterial {...sharedDigitMatProps} />
        </mesh>

        {/* Digit 6 (cracks and dissolves) */}
        <mesh ref={digit6Ref} geometry={geometries.g6} position={[2.34, 0, 0]}>
          <meshPhysicalMaterial {...sharedDigitMatProps} />
        </mesh>

        {/* Digit 7 (reconstructs and glows) */}
        <mesh
          ref={digit7Ref}
          geometry={geometries.g7}
          position={[2.34, 0, 0]}
          visible={false}
        >
          <meshPhysicalMaterial
            color="#FFF8FB"
            emissive="#E8C5A0"
            emissiveIntensity={0.55}
            roughness={0.08}
            metalness={0.42}
            clearcoat={1}
            iridescence={0.75}
            envMapIntensity={1.8}
            transparent
            opacity={0}
          />
        </mesh>

        {/* Swirling particles morphing 6 -> 7 */}
        <points
          ref={morphPointsRef}
          position={[2.34, 0, 0]}
          visible={false}
          frustumCulled={false}
        >
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[morphData.positions, 3]}
            />
            <bufferAttribute
              attach="attributes-aColor"
              args={[morphData.colors, 3]}
            />
            <bufferAttribute
              attach="attributes-aScale"
              args={[morphData.scales, 1]}
            />
            <bufferAttribute
              attach="attributes-aAlpha"
              args={[morphData.alphas, 1]}
            />
          </bufferGeometry>
          <shaderMaterial
            vertexShader={MORPH_VERTEX}
            fragmentShader={MORPH_FRAGMENT}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>

      {/* Reflective glass-like ground + subtle mirrored glow */}
      <group position={[0, -1.35, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[28, 18]} />
          <meshPhysicalMaterial
            color={isCelebrating ? "#FFB7D5" : "#261327"}
            roughness={0.14}
            metalness={0.65}
            clearcoat={1}
            clearcoatRoughness={0.08}
            transparent
            opacity={isCelebrating ? 0.55 : 0.78}
          />
        </mesh>
        {/* Mirrored subtle glow underneath the sculpture */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[0.2, 4.4, 48]} />
          <meshBasicMaterial
            color={isCelebrating ? "#FFF8FB" : "#FF699E"}
            transparent
            opacity={isCelebrating ? 0.22 : 0.14}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Heart-shaped fireworks & confetti */}
      <Fireworks3D
        active={isCelebrating}
        tier={tier}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

export interface NewYearTransitionOverlayProps {
  phase: NewYearPhase;
  isPastMidnight: boolean;
  webglSupported: boolean;
  girlfriendName?: string;
  preMidnightQuote?: string;
  celebrationHeading?: string;
  celebrationLines?: readonly string[];
  onTriggerPreview: () => void;
  onMidnightReached: () => void;
  onSkipMorph?: () => void;
  onContinueToHero: () => void;
}

export function NewYearTransitionOverlay({
  phase,
  isPastMidnight,
  webglSupported,
  girlfriendName = UNIVERSE_CONFIG.partner.girlfriendName,
  preMidnightQuote = UNIVERSE_CONFIG.newYear.preMidnightQuote,
  celebrationHeading = UNIVERSE_CONFIG.newYear.celebrationHeadingPrefix,
  celebrationLines = UNIVERSE_CONFIG.newYear.celebrationLines,
  onTriggerPreview,
  onMidnightReached,
  onSkipMorph,
  onContinueToHero,
}: NewYearTransitionOverlayProps) {
  const isCelebrating = phase === "celebrating-2027";
  const isMorphing = phase === "cracking-6" || phase === "reconstructing-7";

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
      className="relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] select-none"
      aria-label="Goodbye 2026, Hello 2027"
    >
      {/* Top poetic caption */}
      <div className="relative z-10 w-full max-w-2xl text-center pt-1 min-h-[56px] flex items-center justify-center shrink-0">
        <AnimatePresence mode="wait">
          {!isCelebrating ? (
            <motion.p
              key="quote-2026"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.7 }}
              className="font-serif italic text-[clamp(1rem,4vw,1.5rem)] text-[#FFF8FB]/95 text-glow-rose"
            >
              {preMidnightQuote}
            </motion.p>
          ) : (
            <motion.div
              key="quote-2027"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.25 }}
              className="flex flex-col items-center"
            >
              <h2 className="font-serif text-[clamp(1.5rem,6vw,2.75rem)] font-medium text-[#261327] drop-shadow-[0_2px_18px_rgba(255,248,251,0.9)] leading-tight">
                {celebrationHeading
                  .toLowerCase()
                  .includes(girlfriendName.toLowerCase()) ? (
                  celebrationHeading
                ) : (
                  <>
                    {celebrationHeading}{" "}
                    <span className="font-script text-4xl sm:text-5xl md:text-6xl text-[#D6336C] font-normal">
                      {girlfriendName}
                    </span>
                  </>
                )}
              </h2>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Dedicated center stage for 3D 2026 -> 2027 sculpture or WebGL fallback */}
      <div className="relative z-10 flex-1 min-h-[140px] sm:min-h-[200px] w-full flex flex-col items-center justify-center">
        {!webglSupported && (
          <motion.div
            key={isCelebrating ? "2027" : "2026"}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className={`font-serif text-6xl sm:text-8xl font-semibold tracking-widest ${
              isCelebrating
                ? "text-[#D6336C] text-glow-gold"
                : "text-[#FFB7D5] text-glow-rose"
            }`}
          >
            {isCelebrating ? "2027" : "2026"}
          </motion.div>
        )}
      </div>

      {/* Bottom area: Countdown + Preview before midnight OR Celebration lines + Continue */}
      <div className="relative z-10 w-full max-w-xl flex flex-col items-center text-center gap-5 pb-2">
        <AnimatePresence mode="wait">
          {!isCelebrating && !isMorphing && (
            <motion.div
              key="pre-celebration-controls"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col items-center gap-4"
            >
              {!isPastMidnight && (
                <Countdown onMidnightReached={onMidnightReached} />
              )}

              <button
                type="button"
                onClick={onTriggerPreview}
                className="liquid-glass-pill min-h-[46px] inline-flex items-center gap-2.5 rounded-full px-6 py-3 text-sm sm:text-base font-sans font-medium text-[#FFF8FB] hover:border-[#FFB7D5]/65 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#E8C5A0]" />
                <span>{UNIVERSE_CONFIG.newYear.previewButtonLabel}</span>
              </button>
            </motion.div>
          )}

          {isMorphing && (
            <motion.div
              key="morphing-whisper"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <p className="font-serif italic text-base sm:text-lg text-[#FFE4EF]/90">
                Turning the page to 2027...
              </p>
              {onSkipMorph && (
                <button
                  type="button"
                  onClick={onSkipMorph}
                  className="min-h-[44px] rounded-full bg-[#261327]/75 border border-[#FFB7D5]/45 px-5 py-2 text-xs font-sans font-semibold text-[#FFE4EF] cursor-pointer"
                >
                  Skip to 2027 →
                </button>
              )}
            </motion.div>
          )}

          {isCelebrating && (
            <motion.div
              key="celebration-copy"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.35 }}
              className="flex flex-col items-center gap-6"
            >
              <div className="liquid-glass-light rounded-3xl px-6 py-5 sm:px-8 sm:py-6 max-w-md">
                {celebrationLines.map((line, i) => (
                  <p
                    key={i}
                    className={`font-serif text-base sm:text-lg text-[#261327]/90 leading-relaxed ${
                      i === celebrationLines.length - 1
                        ? "italic text-[#D6336C] mt-1 font-medium"
                        : ""
                    }`}
                  >
                    {line}
                  </p>
                ))}
              </div>

              <button
                type="button"
                onClick={onContinueToHero}
                className="liquid-glass-light min-h-[46px] inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm sm:text-base font-sans font-semibold text-[#D6336C] hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer shadow-[0_14px_40px_rgba(214,51,108,0.22)]"
              >
                <span>{UNIVERSE_CONFIG.newYear.continueButtonLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}

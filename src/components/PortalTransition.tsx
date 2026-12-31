"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { motion } from "framer-motion";
import type { PerformanceTier } from "@/types/universe";

const PORTAL_VORTEX_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_VORTEX_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uProgress;

  void main() {
    vec2 centered = vUv - 0.5;
    float r = length(centered) * 2.0;
    float angle = atan(centered.y, centered.x);

    float ring = smoothstep(0.95, 0.45, r) * smoothstep(0.08, 0.38, r);
    float swirl = 0.5 + 0.5 * sin(angle * 6.0 - uTime * 4.5 + r * 12.0);

    vec3 pink = vec3(1.0, 0.412, 0.62);
    vec3 gold = vec3(0.91, 0.773, 0.627);
    vec3 pearl = vec3(1.0, 0.973, 0.984);

    vec3 col = mix(pink, gold, swirl * 0.65);
    col = mix(col, pearl, smoothstep(0.28, 0.0, r));

    float fadeIn = smoothstep(0.08, 0.35, uProgress);
    float fadeOut = 1.0 - smoothstep(0.78, 1.0, uProgress);
    float alpha = (ring * (0.45 + swirl * 0.4) + smoothstep(0.32, 0.0, r) * 0.85) * fadeIn * fadeOut;

    gl_FragColor = vec4(col, alpha);
  }
`;

export interface PortalTransition3DProps {
  /** Progress 0..1 across the portal opening & camera fly-through */
  progress: number;
  tier?: PerformanceTier;
  reducedMotion?: boolean;
}

export function PortalTransition3D({
  progress,
  tier = "balanced",
  reducedMotion = false,
}: PortalTransition3DProps) {
  const vortexMatRef = useRef<THREE.ShaderMaterial>(null);
  const ringsRef = useRef<THREE.Group>(null);

  const ringCount = tier === "high" ? 10 : tier === "balanced" ? 7 : 4;

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
    }),
    []
  );

  useFrame((state) => {
    const elapsed = state.clock.elapsedTime;
    const cam = state.camera;
    if (vortexMatRef.current) {
      vortexMatRef.current.uniforms.uTime.value = elapsed;
      vortexMatRef.current.uniforms.uProgress.value = progress;
    }

    // Camera travels smoothly through the dimensional portal
    const easedTravel =
      progress < 0.22
        ? 0
        : Math.pow((progress - 0.22) / 0.78, 1.75);

    const targetZ = THREE.MathUtils.lerp(5.2, -7.8, easedTravel);
    cam.position.z = targetZ;
    cam.position.x = THREE.MathUtils.lerp(cam.position.x, 0, 0.12);
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, 0, 0.12);

    if (cam instanceof THREE.PerspectiveCamera && !reducedMotion) {
      const warp = Math.sin(easedTravel * Math.PI) * 18;
      cam.fov = 46 + warp;
      cam.updateProjectionMatrix();
    }

    if (ringsRef.current) {
      ringsRef.current.children.forEach((ring, idx) => {
        const mesh = ring as THREE.Mesh;
        const ringExpand = Math.min(1.4, progress * 1.6);
        mesh.scale.setScalar(0.35 + ringExpand * (0.9 + idx * 0.12));
        mesh.rotation.z = elapsed * (idx % 2 === 0 ? 0.6 : -0.6);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        const fadeOut = 1 - THREE.MathUtils.smoothstep(progress, 0.75, 1);
        mat.opacity = THREE.MathUtils.smoothstep(progress, 0.1, 0.35) * fadeOut * 0.68;
      });
    }
  });

  return (
    <group>
      {/* Dimensional luminous portal core */}
      <mesh position={[0, 0, -1.8]} scale={[7.5, 7.5, 1]}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          ref={vortexMatRef}
          vertexShader={PORTAL_VORTEX_VERTEX}
          fragmentShader={PORTAL_VORTEX_FRAGMENT}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Concentric portal tunnel rings */}
      <group ref={ringsRef}>
        {Array.from({ length: ringCount }).map((_, idx) => (
          <mesh key={idx} position={[0, 0, -1.2 - idx * 0.95]}>
            <torusGeometry args={[1.15 + idx * 0.16, 0.024, 16, 72]} />
            <meshBasicMaterial
              color={idx % 2 === 0 ? "#FFB7D5" : "#E8C5A0"}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * HTML/CSS luminous transition veil that bridges the portal travel cleanly,
 * also acting as the non-WebGL portal animation fallback.
 */
export function PortalTransitionOverlay({
  progress,
  onSkip,
}: {
  progress: number;
  onSkip?: () => void;
}) {
  const flashOpacity =
    progress > 0.68 ? Math.sin(((progress - 0.68) / 0.32) * Math.PI) * 0.85 : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pointer-events-none fixed inset-0 z-25 flex flex-col items-center justify-end pb-[max(2rem,env(safe-area-inset-bottom))] overflow-hidden"
      aria-hidden={!onSkip}
    >
      {onSkip && (
        <button
          type="button"
          onClick={onSkip}
          className="pointer-events-auto relative z-30 min-h-[44px] rounded-full bg-[#261327]/75 border border-[#FFB7D5]/45 px-5 py-2 text-xs font-sans font-semibold text-[#FFE4EF] cursor-pointer"
        >
          Skip →
        </button>
      )}
      {/* Concentric light ring pulse */}
      <div
        className="w-64 h-64 rounded-full border border-[#FFB7D5]/60"
        style={{
          transform: `scale(${0.6 + progress * 6.5})`,
          opacity: Math.max(0, 1 - progress * 1.05),
          boxShadow: "0 0 80px rgba(255,105,158,0.65), inset 0 0 50px rgba(232,197,160,0.45)",
        }}
      />

      {/* Luminous pearl-pink bloom flash at portal exit */}
      <div
        className="absolute inset-0 bg-[#FFF8FB]"
        style={{ opacity: flashOpacity }}
      />
    </motion.div>
  );
}

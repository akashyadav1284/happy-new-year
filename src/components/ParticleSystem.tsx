"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { createMiniHeartGeometry } from "@/lib/three/heartGeometry";
import type { PerformanceTier, PointerOffset } from "@/types/universe";

export type ParticleMode = "orbit" | "burst" | "universe";

export interface ParticleSystemProps {
  mode: ParticleMode;
  count: number;
  holdProgress?: number;
  burstProgress?: number;
  pointer?: PointerOffset;
  tier?: PerformanceTier;
  reducedMotion?: boolean;
  /** Lightness factor for bright hero world vs dark midnight plum */
  heroWarmth?: number;
}

const VERTEX_SHADER = /* glsl */ `
  attribute float aScale;
  attribute vec3 aColor;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uPixelRatio;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aScale * uPixelRatio * (180.0 / max(1.2, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float glow = smoothstep(0.5, 0.04, dist);
    float core = smoothstep(0.22, 0.0, dist);
    vec3 finalColor = mix(vColor, vec3(1.0, 0.98, 0.99), core * 0.55);
    gl_FragColor = vec4(finalColor, glow * vAlpha);
  }
`;

function createSeededRandom(initialSeed: number) {
  let seed = initialSeed;
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function ParticleSystem({
  mode,
  count,
  holdProgress = 0,
  burstProgress = 0,
  pointer = { x: 0, y: 0 },
  tier = "balanced",
  reducedMotion = false,
  heroWarmth = 0,
}: ParticleSystemProps) {
  const { gl } = useThree();
  const pointsRef = useRef<THREE.Points>(null);
  const miniHeartsRef = useRef<THREE.Group>(null);

  const particleData = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const alphas = new Float32Array(count);

    const orbitRadius = new Float32Array(count);
    const orbitSpeed = new Float32Array(count);
    const orbitPhase = new Float32Array(count);
    const orbitTilt = new Float32Array(count);
    const burstDir = new Float32Array(count * 3);
    const universeBase = new Float32Array(count * 3);

    const palette = [
      new THREE.Color("#FFF8FB"),
      new THREE.Color("#FFE4EF"),
      new THREE.Color("#FFB7D5"),
      new THREE.Color("#FF699E"),
      new THREE.Color("#E8C5A0"),
    ];

    const rand = createSeededRandom(13372027);

    for (let i = 0; i < count; i++) {
      const r = 1.65 + rand() * 3.1;
      const theta = rand() * Math.PI * 2;
      const tilt = (rand() - 0.5) * Math.PI * 0.9;

      orbitRadius[i] = r;
      orbitSpeed[i] = (0.28 + rand() * 0.55) * (rand() > 0.5 ? 1 : -1);
      orbitPhase[i] = theta;
      orbitTilt[i] = tilt;

      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.sin(theta) * Math.sin(tilt) * r * 0.7;
      positions[i * 3 + 2] = Math.sin(theta) * Math.cos(tilt) * r;

      // Radial burst direction
      const u = rand() * 2 - 1;
      const phi = rand() * Math.PI * 2;
      const sinTheta = Math.sqrt(1 - u * u);
      const speed = 3.2 + rand() * 7.5;
      burstDir[i * 3] = sinTheta * Math.cos(phi) * speed;
      burstDir[i * 3 + 1] = sinTheta * Math.sin(phi) * speed;
      burstDir[i * 3 + 2] = u * speed;

      // Wide universe stars/dust positions
      universeBase[i * 3] = (rand() - 0.5) * 24;
      universeBase[i * 3 + 1] = (rand() - 0.5) * 14;
      universeBase[i * 3 + 2] = -2 - rand() * 14;

      const c = palette[Math.floor(rand() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      scales[i] = 0.45 + rand() * 1.4;
      alphas[i] = 0.45 + rand() * 0.55;
    }

    return {
      positions,
      colors,
      scales,
      alphas,
      orbitRadius,
      orbitSpeed,
      orbitPhase,
      orbitTilt,
      burstDir,
      universeBase,
    };
  }, [count]);

  const shaderUniforms = useMemo(
    () => ({
      uPixelRatio: {
        value: Math.min(gl.getPixelRatio(), 1.5),
      },
    }),
    [gl]
  );

  const miniHeartGeo = useMemo(() => createMiniHeartGeometry(), []);
  const miniHeartCount = tier === "high" ? 7 : tier === "balanced" ? 4 : 2;

  useEffect(() => {
    return () => {
      miniHeartGeo.dispose();
    };
  }, [miniHeartGeo]);

  useFrame((state) => {
    const pts = pointsRef.current;
    if (!pts) return;

    const elapsed = state.clock.elapsedTime;
    const posAttr = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    const alphaAttr = pts.geometry.getAttribute("aAlpha") as THREE.BufferAttribute;
    const posArr = posAttr.array as Float32Array;
    const alphaArr = alphaAttr.array as Float32Array;

    const motionFactor = reducedMotion ? 0.15 : 1;

    if (mode === "orbit") {
      const pullIn = 1 - holdProgress * 0.72;
      const speedBoost = 1 + holdProgress * 2.8;

      for (let i = 0; i < count; i++) {
        const angle =
          particleData.orbitPhase[i] +
          elapsed * particleData.orbitSpeed[i] * speedBoost * motionFactor;
        const r = particleData.orbitRadius[i] * pullIn;
        const tilt = particleData.orbitTilt[i];

        posArr[i * 3] =
          Math.cos(angle) * r + pointer.x * 0.25 * (i % 3 === 0 ? 1 : 0.4);
        posArr[i * 3 + 1] =
          Math.sin(angle) * Math.sin(tilt) * r * 0.72 + pointer.y * 0.2;
        posArr[i * 3 + 2] = Math.sin(angle) * Math.cos(tilt) * r;

        alphaArr[i] =
          (0.42 + 0.45 * Math.sin(elapsed * 2 + i) * 0.5 + holdProgress * 0.4) *
          (1 - burstProgress * 0.2);
      }
    } else if (mode === "burst") {
      const eased = 1 - Math.pow(1 - Math.min(1, burstProgress), 2.2);
      for (let i = 0; i < count; i++) {
        posArr[i * 3] = particleData.burstDir[i * 3] * eased;
        posArr[i * 3 + 1] = particleData.burstDir[i * 3 + 1] * eased;
        posArr[i * 3 + 2] = particleData.burstDir[i * 3 + 2] * eased + 0.6;
        alphaArr[i] = Math.max(0, (1 - eased * 0.88) * 0.95);
      }
    } else {
      // "universe" mode for New Year & Hero
      for (let i = 0; i < count; i++) {
        const bx = particleData.universeBase[i * 3];
        const by = particleData.universeBase[i * 3 + 1];
        const bz = particleData.universeBase[i * 3 + 2];

        const drift = reducedMotion ? 0 : Math.sin(elapsed * 0.35 + i * 0.17) * 0.28;
        posArr[i * 3] = bx + drift + pointer.x * 0.35;
        posArr[i * 3 + 1] =
          by + Math.cos(elapsed * 0.3 + i * 0.21) * 0.22 - pointer.y * 0.25;
        posArr[i * 3 + 2] = bz;

        const twinkle = 0.5 + 0.5 * Math.sin(elapsed * 1.9 + i * 0.9);
        alphaArr[i] = (0.35 + twinkle * 0.55) * (1 - heroWarmth * 0.12);
      }
    }

    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;

    // Orbiting mini hearts in Hero universe
    if (miniHeartsRef.current && mode === "universe" && !reducedMotion) {
      miniHeartsRef.current.children.forEach((child, idx) => {
        const angle = elapsed * (0.28 + idx * 0.04) + (idx * Math.PI * 2) / miniHeartCount;
        const radius = 2.6 + (idx % 3) * 0.65;
        child.position.set(
          Math.cos(angle) * radius + pointer.x * 0.3,
          Math.sin(angle * 1.3) * 0.7 + (idx % 2 === 0 ? 0.3 : -0.3),
          Math.sin(angle) * radius * 0.55 - 0.5
        );
        child.rotation.y = -angle;
        child.rotation.z = Math.sin(elapsed + idx) * 0.18;
      });
    }
  });

  return (
    <group>
      <points ref={pointsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particleData.positions, 3]}
          />
          <bufferAttribute
            attach="attributes-aColor"
            args={[particleData.colors, 3]}
          />
          <bufferAttribute
            attach="attributes-aScale"
            args={[particleData.scales, 1]}
          />
          <bufferAttribute
            attach="attributes-aAlpha"
            args={[particleData.alphas, 1]}
          />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          uniforms={shaderUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {mode === "universe" && heroWarmth > 0.4 && (
        <group ref={miniHeartsRef}>
          {Array.from({ length: miniHeartCount }).map((_, idx) => (
            <mesh key={idx} geometry={miniHeartGeo}>
              <meshPhysicalMaterial
                color={idx % 2 === 0 ? "#FFB7D5" : "#E8C5A0"}
                emissive="#FF699E"
                emissiveIntensity={0.45}
                roughness={0.15}
                clearcoat={0.9}
                transparent
                opacity={0.78}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

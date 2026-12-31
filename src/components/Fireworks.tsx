"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { PerformanceTier } from "@/types/universe";

const FIREWORK_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uPixelRatio;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (190.0 / max(1.4, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FIREWORK_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = smoothstep(0.5, 0.02, d);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

export interface Fireworks3DProps {
  active: boolean;
  tier?: PerformanceTier;
  reducedMotion?: boolean;
}

interface BurstSpec {
  center: THREE.Vector3;
  phaseOffset: number;
  period: number;
  scale: number;
  primaryColor: THREE.Color;
  accentColor: THREE.Color;
}

/**
 * Renders 3D heart-shaped fireworks + falling pink and champagne-gold confetti.
 */
export function Fireworks3D({
  active,
  tier = "balanced",
  reducedMotion = false,
}: Fireworks3DProps) {
  const heartPointsRef = useRef<THREE.Points>(null);
  const confettiRef = useRef<THREE.InstancedMesh>(null);

  const burstCount = tier === "high" ? 5 : tier === "balanced" ? 4 : 2;
  const ptsPerBurst = tier === "high" ? 130 : tier === "balanced" ? 90 : 54;
  const totalPts = burstCount * ptsPerBurst;
  const confettiCount = tier === "high" ? 160 : tier === "balanced" ? 95 : 42;

  const bursts = useMemo<BurstSpec[]>(() => {
    const specs: BurstSpec[] = [
      {
        center: new THREE.Vector3(-2.6, 2.1, -3.4),
        phaseOffset: 0.0,
        period: 3.1,
        scale: 0.085,
        primaryColor: new THREE.Color("#FF699E"),
        accentColor: new THREE.Color("#FFF8FB"),
      },
      {
        center: new THREE.Vector3(2.7, 2.3, -3.8),
        phaseOffset: 1.05,
        period: 3.4,
        scale: 0.09,
        primaryColor: new THREE.Color("#E8C5A0"),
        accentColor: new THREE.Color("#FFB7D5"),
      },
      {
        center: new THREE.Vector3(0.1, 2.9, -4.6),
        phaseOffset: 2.15,
        period: 3.6,
        scale: 0.1,
        primaryColor: new THREE.Color("#FFB7D5"),
        accentColor: new THREE.Color("#E8C5A0"),
      },
      {
        center: new THREE.Vector3(-1.4, 1.5, -2.8),
        phaseOffset: 1.6,
        period: 2.9,
        scale: 0.072,
        primaryColor: new THREE.Color("#D6336C"),
        accentColor: new THREE.Color("#FFE4EF"),
      },
      {
        center: new THREE.Vector3(1.6, 1.6, -3.0),
        phaseOffset: 2.6,
        period: 3.2,
        scale: 0.075,
        primaryColor: new THREE.Color("#FF699E"),
        accentColor: new THREE.Color("#E8C5A0"),
      },
    ];
    return specs.slice(0, burstCount);
  }, [burstCount]);

  const fireworkBuffers = useMemo(() => {
    const positions = new Float32Array(totalPts * 3);
    const colors = new Float32Array(totalPts * 3);
    const sizes = new Float32Array(totalPts);
    const alphas = new Float32Array(totalPts);
    const heartDirs = new Float32Array(totalPts * 3);

    let seed = 2027999;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let b = 0; b < burstCount; b++) {
      const spec = bursts[b];
      for (let i = 0; i < ptsPerBurst; i++) {
        const idx = b * ptsPerBurst + i;
        const t = (i / ptsPerBurst) * Math.PI * 2;
        const jitter = 0.92 + rand() * 0.16;

        // Parametric heart curve
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy =
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t);
        const hz = (rand() - 0.5) * 2.2;

        heartDirs[idx * 3] = hx * spec.scale * jitter;
        heartDirs[idx * 3 + 1] = hy * spec.scale * jitter;
        heartDirs[idx * 3 + 2] = hz * spec.scale;

        const c = i % 3 === 0 ? spec.accentColor : spec.primaryColor;
        colors[idx * 3] = c.r;
        colors[idx * 3 + 1] = c.g;
        colors[idx * 3 + 2] = c.b;

        sizes[idx] = 0.9 + rand() * 1.1;
        alphas[idx] = 0;
      }
    }

    return { positions, colors, sizes, alphas, heartDirs };
  }, [burstCount, bursts, ptsPerBurst, totalPts]);

  const confettiData = useMemo(() => {
    const items = [];
    let seed = 88122027;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const colors = [
      new THREE.Color("#FFB7D5"),
      new THREE.Color("#FF699E"),
      new THREE.Color("#E8C5A0"),
      new THREE.Color("#FFF8FB"),
    ];

    for (let i = 0; i < confettiCount; i++) {
      items.push({
        x: (rand() - 0.5) * 14,
        startY: rand() * 9.2,
        z: -1.5 - rand() * 6,
        speed: 0.95 + rand() * 1.45,
        swayFreq: 1.2 + rand() * 1.8,
        swayAmp: 0.25 + rand() * 0.45,
        phase: rand() * Math.PI * 2,
        rotSpeed: (rand() - 0.5) * 3.2,
        color: colors[i % colors.length],
      });
    }
    return items;
  }, [confettiCount]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const uniforms = useMemo(
    () => ({
      uPixelRatio: {
        value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1.5,
      },
    }),
    []
  );

  useFrame((state) => {
    if (!active) return;
    const elapsed = state.clock.elapsedTime;

    // Update heart-shaped fireworks
    if (heartPointsRef.current) {
      const posAttr = heartPointsRef.current.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      const alphaAttr = heartPointsRef.current.geometry.getAttribute(
        "aAlpha"
      ) as THREE.BufferAttribute;
      const posArr = posAttr.array as Float32Array;
      const alphaArr = alphaAttr.array as Float32Array;

      for (let b = 0; b < burstCount; b++) {
        const spec = bursts[b];
        const cycle = reducedMotion
          ? 0.45
          : ((elapsed + spec.phaseOffset) % spec.period) / spec.period;

        // 0..0.18 launch trail, 0.18..1.0 heart bloom & gentle gravity fall
        const isBloomed = cycle >= 0.18;
        const bloomT = isBloomed ? (cycle - 0.18) / 0.82 : 0;
        const expand = 1 - Math.pow(1 - bloomT, 2.5);
        const gravity = bloomT * bloomT * 0.48;
        const fade = isBloomed
          ? Math.sin(Math.min(1, bloomT) * Math.PI) * (1 - bloomT * 0.45)
          : 0.7;

        for (let i = 0; i < ptsPerBurst; i++) {
          const idx = b * ptsPerBurst + i;
          if (!isBloomed) {
            const launchY = THREE.MathUtils.lerp(-2.2, spec.center.y, cycle / 0.18);
            posArr[idx * 3] = spec.center.x;
            posArr[idx * 3 + 1] = launchY;
            posArr[idx * 3 + 2] = spec.center.z;
            alphaArr[idx] = i % 12 === 0 ? 0.65 : 0;
          } else {
            posArr[idx * 3] =
              spec.center.x + fireworkBuffers.heartDirs[idx * 3] * expand;
            posArr[idx * 3 + 1] =
              spec.center.y +
              fireworkBuffers.heartDirs[idx * 3 + 1] * expand -
              gravity;
            posArr[idx * 3 + 2] =
              spec.center.z + fireworkBuffers.heartDirs[idx * 3 + 2] * expand;
            alphaArr[idx] = Math.max(0, fade * 0.95);
          }
        }
      }

      posAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
    }

    // Update falling pink & gold confetti
    if (confettiRef.current) {
      const span = 9.2;
      for (let i = 0; i < confettiCount; i++) {
        const item = confettiData[i];
        const fallOffset = reducedMotion ? 0 : elapsed * item.speed;
        const wrappedY =
          (((item.startY - fallOffset) % span) + span) % span - 3.8;
        const swayX = reducedMotion
          ? 0
          : Math.sin(elapsed * item.swayFreq + item.phase) * item.swayAmp;

        dummy.position.set(item.x + swayX, wrappedY, item.z);
        dummy.rotation.set(
          elapsed * item.rotSpeed + item.phase,
          elapsed * item.rotSpeed * 0.7,
          item.phase
        );
        dummy.scale.set(0.065, 0.11, 0.02);
        dummy.updateMatrix();
        confettiRef.current.setMatrixAt(i, dummy.matrix);
        confettiRef.current.setColorAt(i, item.color);
      }
      confettiRef.current.instanceMatrix.needsUpdate = true;
      if (confettiRef.current.instanceColor) {
        confettiRef.current.instanceColor.needsUpdate = true;
      }
    }
  });

  if (!active) return null;

  return (
    <group>
      <points ref={heartPointsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[fireworkBuffers.positions, 3]}
          />
          <bufferAttribute
            attach="attributes-aColor"
            args={[fireworkBuffers.colors, 3]}
          />
          <bufferAttribute
            attach="attributes-aSize"
            args={[fireworkBuffers.sizes, 1]}
          />
          <bufferAttribute
            attach="attributes-aAlpha"
            args={[fireworkBuffers.alphas, 1]}
          />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={FIREWORK_VERTEX}
          fragmentShader={FIREWORK_FRAGMENT}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <instancedMesh
        ref={confettiRef}
        args={[undefined, undefined, confettiCount]}
        frustumCulled={false}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial side={THREE.DoubleSide} transparent opacity={0.9} />
      </instancedMesh>
    </group>
  );
}

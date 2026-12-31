"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Fireworks3D } from "@/components/Fireworks";
import type { MemoryPhoto } from "@/types/content";
import type { PerformanceTier, PointerOffset } from "@/types/universe";

export type GrandFinaleStep =
  | "seq1-universe"
  | "seq2-memories"
  | "seq3-heart"
  | "seq4-touch"
  | "seq5-fireworks"
  | "final-message"
  | "midnight-surprise"
  | "certificate"
  | "final-ending";

const STAR_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  varying float vAlpha;
  varying vec3 vColor;
  uniform float uPixelRatio;

  void main() {
    vAlpha = aAlpha;
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (140.0 / max(1.8, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const STAR_FRAG = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = smoothstep(0.5, 0.04, d);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

/**
 * Generates vertical floating memory plane using local TextureLoader + clean fallback.
 */
function FinaleMemoryCard3D({
  memory,
  index,
  total,
  activeIndex,
}: {
  memory: MemoryPhoto;
  index: number;
  total: number;
  activeIndex: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [tex, setTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loadedTex: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();
    loader.setWithCredentials(true);

    loader.load(
      memory.src,
      (t) => {
        if (cancelled) {
          t.dispose();
          return;
        }
        t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        loadedTex = t;
        setTex(t);
      },
      undefined,
      () => {
        // Fallback solid blush surface when asset fails or missing
      }
    );

    return () => {
      cancelled = true;
      if (loadedTex) loadedTex.dispose();
    };
  }, [memory.src]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const rel = index - activeIndex;
    const targetY = -rel * 2.15 + Math.sin(state.clock.elapsedTime * 1.1 + index) * 0.08;
    const targetZ = Math.abs(rel) * -1.4 + 0.6;
    const targetX = (index % 2 === 0 ? -0.25 : 0.25) * (Math.abs(rel) > 0 ? 1 : 0.35);

    g.position.x = THREE.MathUtils.lerp(g.position.x, targetX, Math.min(1, delta * 3.5));
    g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, Math.min(1, delta * 3.5));
    g.position.z = THREE.MathUtils.lerp(g.position.z, targetZ, Math.min(1, delta * 3.5));
    g.rotation.y = THREE.MathUtils.lerp(
      g.rotation.y,
      (index % 2 === 0 ? 0.14 : -0.14) + Math.sin(state.clock.elapsedTime * 0.7 + index) * 0.05,
      Math.min(1, delta * 3)
    );
  });

  const aspect = Math.max(0.42, Math.min(1.75, memory.aspectRatio || 1));
  const w = aspect >= 1 ? 1.55 : 1.55 * aspect;
  const h = aspect >= 1 ? 1.55 / aspect : 1.55;

  return (
    <group ref={groupRef} position={[0, -(index - total / 2) * 2.1, -index * 0.9]}>
      {/* Ivory Polaroid backing */}
      <mesh position={[0, -0.08, -0.02]}>
        <planeGeometry args={[w + 0.2, h + 0.38]} />
        <meshBasicMaterial color="#FFF8FB" transparent opacity={0.94} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <planeGeometry args={[w, h]} />
        {tex ? (
          <meshBasicMaterial key={tex.uuid} map={tex} />
        ) : (
          <meshBasicMaterial key="loading" color="#FFB7D5" />
        )}
      </mesh>
    </group>
  );
}

/**
 * Giant Beating Particle Heart + Golden Particle Infinity Symbol (∞)
 */
function ParticleHeartAndInfinity3D({
  tier,
  holdProgress,
  reducedMotion,
  showInfinity,
  explodeProgress,
}: {
  tier: PerformanceTier;
  holdProgress: number;
  reducedMotion: boolean;
  showInfinity: boolean;
  explodeProgress: number;
}) {
  const { gl } = useThree();
  const heartPointsRef = useRef<THREE.Points>(null);
  const infinityPointsRef = useRef<THREE.Points>(null);

  const heartCount = tier === "high" ? 900 : tier === "balanced" ? 520 : 240;
  const infCount = tier === "high" ? 260 : tier === "balanced" ? 160 : 80;

  const heartBuffers = useMemo(() => {
    const base = new Float32Array(heartCount * 3);
    const scatter = new Float32Array(heartCount * 3);
    const positions = new Float32Array(heartCount * 3);
    const colors = new Float32Array(heartCount * 3);
    const sizes = new Float32Array(heartCount);
    const alphas = new Float32Array(heartCount);

    const palette = [
      new THREE.Color("#FF699E"),
      new THREE.Color("#FFB7D5"),
      new THREE.Color("#FFF8FB"),
      new THREE.Color("#E8C5A0"),
    ];

    for (let i = 0; i < heartCount; i++) {
      const t = (i / heartCount) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy =
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t);
      const radial = 0.72 + ((i * 37) % 100) / 340;
      const zSpread = (((i * 73) % 100) / 100 - 0.5) * 0.48;

      const x = (hx / 13.5) * radial;
      const y = (hy / 13.5) * radial + 0.28;
      base[i * 3] = x;
      base[i * 3 + 1] = y;
      base[i * 3 + 2] = zSpread;

      const ang = (i * 2.3999) % (Math.PI * 2);
      const dist = 3.5 + ((i * 19) % 40) / 8;
      scatter[i * 3] = Math.cos(ang) * dist;
      scatter[i * 3 + 1] = Math.sin(ang) * dist;
      scatter[i * 3 + 2] = (Math.sin(i) * 3.2);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = zSpread;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      sizes[i] = 1.6 + ((i * 17) % 10) * 0.22;
      alphas[i] = 0.85;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: gl.getPixelRatio() },
      },
    });

    return { geo, mat, base, scatter };
  }, [gl, heartCount]);

  const infinityBuffers = useMemo(() => {
    const pos = new Float32Array(infCount * 3);
    const colors = new Float32Array(infCount * 3);
    const sizes = new Float32Array(infCount);
    const alphas = new Float32Array(infCount);
    const gold = new THREE.Color("#E8C5A0");
    const pearl = new THREE.Color("#FFF8FB");

    for (let i = 0; i < infCount; i++) {
      const t = (i / infCount) * Math.PI * 2;
      const denom = 1 + Math.sin(t) * Math.sin(t);
      const x = (1.15 * Math.cos(t)) / denom;
      const y = (1.15 * Math.sin(t) * Math.cos(t)) / denom - 1.35;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(t * 2) * 0.12;

      const c = i % 3 === 0 ? pearl : gold;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      sizes[i] = 1.9 + (i % 4) * 0.35;
      alphas[i] = 0.92;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: gl.getPixelRatio() },
      },
    });

    return { geo, mat };
  }, [gl, infCount]);

  useEffect(() => {
    return () => {
      heartBuffers.geo.dispose();
      heartBuffers.mat.dispose();
      infinityBuffers.geo.dispose();
      infinityBuffers.mat.dispose();
    };
  }, [heartBuffers, infinityBuffers]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const speed = 2.6 + holdProgress * 7.5;
    const beat = reducedMotion
      ? 1
      : 1 + 0.065 * Math.pow(Math.max(0, Math.sin(t * speed)), 4) + holdProgress * 0.12;

    const posAttr = heartBuffers.geo.getAttribute("position") as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const { base, scatter } = heartBuffers;

    for (let i = 0; i < heartCount; i++) {
      const ix = i * 3;
      const bx = base[ix] * beat;
      const by = base[ix + 1] * beat;
      const bz = base[ix + 2];

      arr[ix] = THREE.MathUtils.lerp(bx, scatter[ix], explodeProgress);
      arr[ix + 1] = THREE.MathUtils.lerp(by, scatter[ix + 1], explodeProgress);
      arr[ix + 2] = THREE.MathUtils.lerp(bz, scatter[ix + 2], explodeProgress);
    }
    posAttr.needsUpdate = true;

    const alphaAttr = heartBuffers.geo.getAttribute("aAlpha") as THREE.BufferAttribute;
    const alphaArr = alphaAttr.array as Float32Array;
    for (let i = 0; i < heartCount; i++) {
      alphaArr[i] = Math.max(0, 0.9 - explodeProgress * 0.9);
    }
    alphaAttr.needsUpdate = true;

    if (heartPointsRef.current && !reducedMotion) {
      heartPointsRef.current.rotation.y = Math.sin(t * 0.55) * 0.25;
    }
    if (infinityPointsRef.current && !reducedMotion) {
      infinityPointsRef.current.rotation.z = Math.sin(t * 0.8) * 0.05;
    }
  });

  return (
    <group>
      <points
        ref={heartPointsRef}
        geometry={heartBuffers.geo}
        material={heartBuffers.mat}
      />
      {showInfinity && explodeProgress < 0.8 && (
        <points
          ref={infinityPointsRef}
          geometry={infinityBuffers.geo}
          material={infinityBuffers.mat}
        />
      )}
    </group>
  );
}

export interface GrandFinale3DProps {
  step: GrandFinaleStep;
  memories: MemoryPhoto[];
  memoryIndex: number;
  holdProgress: number;
  pointer: PointerOffset;
  tier: PerformanceTier;
  reducedMotion: boolean;
  midnightUnlocked: boolean;
}

export function GrandFinale3D({
  step,
  memories,
  memoryIndex,
  holdProgress,
  pointer,
  tier,
  reducedMotion,
  midnightUnlocked,
}: GrandFinale3DProps) {
  const { gl } = useThree();
  const starRef = useRef<THREE.Points>(null);

  const starCount = tier === "high" ? 1400 : tier === "balanced" ? 680 : 240;

  const starData = useMemo(() => {
    const pos = new Float32Array(starCount * 3);
    const orig = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const alphas = new Float32Array(starCount);

    const palette = [
      new THREE.Color("#FFF8FB"),
      new THREE.Color("#FFB7D5"),
      new THREE.Color("#E8C5A0"),
    ];

    for (let i = 0; i < starCount; i++) {
      const x = (((i * 97) % 1000) / 1000 - 0.5) * 16;
      const y = (((i * 193) % 1000) / 1000 - 0.5) * 16;
      const z = -(((i * 313) % 1000) / 1000) * 18 - 1;
      pos[i * 3] = orig[i * 3] = x;
      pos[i * 3 + 1] = orig[i * 3 + 1] = y;
      pos[i * 3 + 2] = orig[i * 3 + 2] = z;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      sizes[i] = 1.2 + (i % 5) * 0.45;
      alphas[i] = 0.5 + (i % 5) * 0.1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: gl.getPixelRatio() },
      },
    });

    return { geo, mat, orig };
  }, [gl, starCount]);

  useEffect(() => {
    return () => {
      starData.geo.dispose();
      starData.mat.dispose();
    };
  }, [starData]);

  useFrame((state, delta) => {
    const cam = state.camera;
    const targetX = reducedMotion ? 0 : pointer.x * 0.45;
    const targetY = reducedMotion ? 0 : pointer.y * 0.35;
    const targetZ = step === "seq2-memories" ? 4.6 : 5.4;

    cam.position.x = THREE.MathUtils.lerp(cam.position.x, targetX, Math.min(1, delta * 2.5));
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, targetY, Math.min(1, delta * 2.5));
    cam.position.z = THREE.MathUtils.lerp(cam.position.z, targetZ, Math.min(1, delta * 2.5));
    cam.lookAt(0, 0, 0);

    // Pull stars inward gently during Sequence 4 Final Touch hold
    const posAttr = starData.geo.getAttribute("position") as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const pull = step === "seq4-touch" ? holdProgress * 0.68 : 0;
    const drift = reducedMotion ? 0 : state.clock.elapsedTime * 0.08;

    for (let i = 0; i < starCount; i++) {
      const ix = i * 3;
      arr[ix] = starData.orig[ix] * (1 - pull) + Math.sin(drift + i) * 0.08;
      arr[ix + 1] = starData.orig[ix + 1] * (1 - pull);
      arr[ix + 2] = starData.orig[ix + 2] * (1 - pull * 0.4);
    }
    posAttr.needsUpdate = true;
  });

  const showFireworks =
    step === "seq5-fireworks" ||
    (step === "midnight-surprise" && midnightUnlocked);

  return (
    <group>
      <points
        ref={starRef}
        geometry={starData.geo}
        material={starData.mat}
      />

      {step === "seq2-memories" && (
        <group>
          {memories.slice(0, 6).map((mem, idx) => (
            <FinaleMemoryCard3D
              key={mem.id}
              memory={mem}
              index={idx}
              total={Math.min(6, memories.length)}
              activeIndex={memoryIndex}
            />
          ))}
        </group>
      )}

      {(step === "seq3-heart" || step === "seq4-touch") && (
        <ParticleHeartAndInfinity3D
          tier={tier}
          holdProgress={holdProgress}
          reducedMotion={reducedMotion}
          showInfinity
          explodeProgress={step === "seq4-touch" ? Math.max(0, (holdProgress - 0.92) / 0.08) : 0}
        />
      )}

      <Fireworks3D
        active={showFireworks}
        tier={tier}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

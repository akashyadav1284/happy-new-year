"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { NewYearWish27 } from "@/types/phase3";
import type { PerformanceTier, PointerOffset } from "@/types/universe";

const FIREFLY_VERTEX = /* glsl */ `
  attribute float aPhase;
  varying float vAlpha;
  uniform float uTime;
  uniform float uPixelRatio;

  void main() {
    vAlpha = 0.45 + 0.55 * sin(uTime * 2.2 + aPhase);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = 11.0 * uPixelRatio * (5.0 / max(1.5, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FIREFLY_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(1.0, 0.86, 0.68, glow * vAlpha);
  }
`;

interface WishingFlowerProps {
  wish: NewYearWish27;
  bloomed: boolean;
  isActive: boolean;
  petalGeo: THREE.BufferGeometry;
  reducedMotion: boolean;
  onSelect: (wish: NewYearWish27) => void;
}

function WishingFlower({
  wish,
  bloomed,
  isActive,
  petalGeo,
  reducedMotion,
  onSelect,
}: WishingFlowerProps) {
  const flowerRef = useRef<THREE.Group>(null);
  const petalsRef = useRef<THREE.Group>(null);
  const bloomAmtRef = useRef(bloomed ? 1 : 0);

  useFrame((state) => {
    const target = bloomed ? 1 : 0;
    bloomAmtRef.current = THREE.MathUtils.lerp(
      bloomAmtRef.current,
      target,
      reducedMotion ? 0.45 : 0.09
    );

    if (flowerRef.current) {
      const floatY = reducedMotion
        ? 0
        : Math.sin(state.clock.elapsedTime * 1.4 + wish.number) * 0.04;
      flowerRef.current.position.y =
        -0.75 + bloomAmtRef.current * 0.22 + floatY;
      flowerRef.current.scale.setScalar(
        isActive ? 1.28 : 0.92 + bloomAmtRef.current * 0.18
      );
    }

    if (petalsRef.current) {
      petalsRef.current.children.forEach((p, idx) => {
        const tilt = THREE.MathUtils.lerp(0.28, 1.05, bloomAmtRef.current);
        p.rotation.x = tilt;
        p.rotation.y = (idx / 5) * Math.PI * 2;
      });
    }
  });

  return (
    <group
      ref={flowerRef}
      position={[wish.x, -0.75, wish.z]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 8) return;
        onSelect(wish);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {/* Stem */}
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.015, 0.02, 0.5, 6]} />
        <meshStandardMaterial color="#6A456A" roughness={0.8} />
      </mesh>

      {/* Glowing core */}
      <mesh>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshStandardMaterial
          color={bloomed ? "#E8C5A0" : "#FFB7D5"}
          emissive={bloomed ? "#E8C5A0" : "#FF699E"}
          emissiveIntensity={bloomed ? 1.5 : 0.55}
        />
      </mesh>

      {/* 5 Blooming Petals */}
      <group ref={petalsRef}>
        {[0, 1, 2, 3, 4].map((idx) => (
          <group key={idx} rotation={[0, (idx / 5) * Math.PI * 2, 0]}>
            <mesh geometry={petalGeo} position={[0, 0.06, 0.08]}>
              <meshPhysicalMaterial
                color={bloomed ? "#FFE4EF" : "#FFB7D5"}
                emissive={bloomed ? "#FF699E" : "#C9528A"}
                emissiveIntensity={bloomed ? 0.42 : 0.18}
                roughness={0.25}
                transparent
                opacity={0.92}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export interface WishingGarden3DProps {
  wishes: NewYearWish27[];
  discoveredIds: string[];
  activeWishId: string | null;
  pointer: PointerOffset;
  tier: PerformanceTier;
  reducedMotion: boolean;
  onSelectWish: (wish: NewYearWish27) => void;
}

export function WishingGarden3D({
  wishes,
  discoveredIds,
  activeWishId,
  pointer,
  tier,
  reducedMotion,
  onSelectWish,
}: WishingGarden3DProps) {
  const { viewport } = useThree();
  const butterfliesRef = useRef<THREE.Group>(null);
  const fireflyMatRef = useRef<THREE.ShaderMaterial>(null);

  const petalGeo = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.095, 10, 10);
    geo.scale(0.8, 1.35, 0.25);
    return geo;
  }, []);

  const fireflyCount = tier === "high" ? 90 : tier === "balanced" ? 50 : 25;
  const fireflyData = useMemo(() => {
    const positions = new Float32Array(fireflyCount * 3);
    const phases = new Float32Array(fireflyCount);
    let seed = 272027;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < fireflyCount; i++) {
      positions[i * 3] = (rand() - 0.5) * 10;
      positions[i * 3 + 1] = -0.6 + rand() * 3.0;
      positions[i * 3 + 2] = -4 + rand() * 6.5;
      phases[i] = rand() * Math.PI * 2;
    }
    return { positions, phases };
  }, [fireflyCount]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: {
        value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1.5,
      },
    }),
    []
  );

  useEffect(() => {
    return () => {
      petalGeo.dispose();
    };
  }, [petalGeo]);

  const discoveredSet = useMemo(() => new Set(discoveredIds), [discoveredIds]);
  const butterflyCount = tier === "minimal" ? 3 : 6;

  useFrame((state) => {
    const cam = state.camera;
    const elapsed = state.clock.elapsedTime;
    const isNarrow = viewport.width < 5;

    cam.position.x = THREE.MathUtils.lerp(
      cam.position.x,
      reducedMotion ? 0 : pointer.x * 0.55,
      0.05
    );
    cam.position.y = THREE.MathUtils.lerp(
      cam.position.y,
      1.25 + (reducedMotion ? 0 : -pointer.y * 0.25),
      0.05
    );
    cam.position.z = THREE.MathUtils.lerp(
      cam.position.z,
      isNarrow ? 6.6 : 5.4,
      0.06
    );
    cam.lookAt(0, -0.35, -0.6);

    if (fireflyMatRef.current && !reducedMotion) {
      fireflyMatRef.current.uniforms.uTime.value = elapsed;
    }

    if (butterfliesRef.current && !reducedMotion) {
      butterfliesRef.current.children.forEach((b, idx) => {
        const t = elapsed * (0.45 + idx * 0.06) + idx * 1.4;
        b.position.set(
          Math.sin(t) * (2.2 + (idx % 3) * 0.7),
          0.35 + Math.sin(t * 2.1) * 0.45,
          -1 + Math.cos(t * 0.8) * 1.8
        );
        b.rotation.y = Math.cos(t) * 0.8;
        const leftWing = b.children[0];
        const rightWing = b.children[1];
        const flap = Math.sin(elapsed * 11 + idx) * 0.65;
        if (leftWing) leftWing.rotation.z = flap;
        if (rightWing) rightWing.rotation.z = -flap;
      });
    }
  });

  return (
    <group>
      {/* Dreamy Lavender-Plum Moonlight Tint */}
      <mesh position={[0, 3.2, -9]}>
        <sphereGeometry args={[1.15, 24, 24]} />
        <meshBasicMaterial color="#FFF8FB" />
      </mesh>
      <mesh position={[0, 3.2, -9.2]}>
        <sphereGeometry args={[1.7, 24, 24]} />
        <meshBasicMaterial color="#FFB7D5" transparent opacity={0.22} />
      </mesh>

      {/* Cherry Blossom Trees */}
      {[
        [-3.9, -0.9, -3.4],
        [4.1, -0.9, -3.8],
        [-2.2, -0.9, -5.2],
      ].map(([tx, ty, tz], idx) => (
        <group key={idx} position={[tx, ty, tz]}>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.1, 0.16, 2.5, 8]} />
            <meshStandardMaterial color="#4B2846" roughness={0.9} />
          </mesh>
          <mesh position={[0, 2.6, 0]}>
            <sphereGeometry args={[1.15, 14, 14]} />
            <meshStandardMaterial
              color="#FFB7D5"
              emissive="#FF699E"
              emissiveIntensity={0.22}
              roughness={0.7}
            />
          </mesh>
          <mesh position={[0.65, 2.3, 0.35]}>
            <sphereGeometry args={[0.78, 12, 12]} />
            <meshStandardMaterial
              color="#FFE4EF"
              emissive="#FFB7D5"
              emissiveIntensity={0.2}
              roughness={0.7}
            />
          </mesh>
        </group>
      ))}

      {/* Reflective Moonlit Water Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.02, -0.8]}>
        <planeGeometry args={[28, 22]} />
        <meshPhysicalMaterial
          color="#3A1D42"
          roughness={0.1}
          metalness={0.7}
          clearcoat={1}
          clearcoatRoughness={0.08}
          transparent
          opacity={0.82}
        />
      </mesh>

      {/* 27 Glowing Wishes Flowers */}
      {wishes.map((wish) => (
        <WishingFlower
          key={wish.id}
          wish={wish}
          bloomed={discoveredSet.has(wish.id)}
          isActive={activeWishId === wish.id}
          petalGeo={petalGeo}
          reducedMotion={reducedMotion}
          onSelect={onSelectWish}
        />
      ))}

      {/* Glowing Butterflies */}
      <group ref={butterfliesRef}>
        {Array.from({ length: butterflyCount }).map((_, idx) => (
          <group key={idx}>
            <mesh position={[-0.07, 0, 0]}>
              <planeGeometry args={[0.14, 0.1]} />
              <meshBasicMaterial
                color={idx % 2 === 0 ? "#FFB7D5" : "#E8C5A0"}
                side={THREE.DoubleSide}
                transparent
                opacity={0.85}
              />
            </mesh>
            <mesh position={[0.07, 0, 0]}>
              <planeGeometry args={[0.14, 0.1]} />
              <meshBasicMaterial
                color={idx % 2 === 0 ? "#FFB7D5" : "#E8C5A0"}
                side={THREE.DoubleSide}
                transparent
                opacity={0.85}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Floating Fireflies */}
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[fireflyData.positions, 3]}
          />
          <bufferAttribute
            attach="attributes-aPhase"
            args={[fireflyData.phases, 1]}
          />
        </bufferGeometry>
        <shaderMaterial
          ref={fireflyMatRef}
          vertexShader={FIREFLY_VERTEX}
          fragmentShader={FIREFLY_FRAGMENT}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

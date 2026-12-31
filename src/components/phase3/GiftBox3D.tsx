"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { createHeartGeometry } from "@/lib/three/heartGeometry";
import { Fireworks3D } from "@/components/Fireworks";
import type { PerformanceTier, PointerOffset } from "@/types/universe";

export interface GiftBox3DProps {
  isOpen: boolean;
  openProgress: number; // 0..1
  biggestSurpriseActive?: boolean;
  pointer: PointerOffset;
  tier: PerformanceTier;
  reducedMotion: boolean;
  onPullRibbon: () => void;
}

function createRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevelSize = 0.035
): THREE.ExtrudeGeometry {
  const w = width - bevelSize * 2;
  const d = depth - bevelSize * 2;
  const r = Math.min(radius, w * 0.4, d * 0.4);
  const hw = w / 2;
  const hd = d / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, height - bevelSize * 2),
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize,
    bevelThickness: bevelSize,
    curveSegments: 12,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

function createNameTagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, "#FFF8FB");
    grad.addColorStop(1, "#FFE4EF");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = "#E8C5A0";
    ctx.lineWidth = 14;
    ctx.strokeRect(26, 26, 460, 460);

    ctx.fillStyle = "#D6336C";
    ctx.font = "italic 60px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("For Guddu", 256, 250);

    ctx.fillStyle = "#B8844A";
    ctx.font = "34px Georgia, serif";
    ctx.fillText("♡ Baby ♡", 256, 322);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function GiftBox3D({
  isOpen,
  openProgress,
  biggestSurpriseActive = false,
  pointer,
  tier,
  reducedMotion,
  onPullRibbon,
}: GiftBox3DProps) {
  const { viewport } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const bowRef = useRef<THREE.Group>(null);
  const burstHeartsRef = useRef<THREE.Group>(null);
  const sparklesRef = useRef<THREE.Points>(null);
  const bigHeartRef = useRef<THREE.Mesh>(null);
  const petalsRef = useRef<THREE.Group>(null);

  const geometries = useMemo(() => {
    const baseBox = createRoundedBoxGeometry(1.62, 1.02, 1.62, 0.14, 0.04);
    const lidBox = createRoundedBoxGeometry(1.74, 0.24, 1.74, 0.15, 0.035);
    const goldEdge = createRoundedBoxGeometry(1.68, 0.08, 1.68, 0.14, 0.018);
    const miniHeart = createHeartGeometry({
      curveSegments: tier === "minimal" ? 12 : 20,
      bevelSegments: 4,
      scale: 0.14,
    });
    const tagHeart = createHeartGeometry({
      curveSegments: 22,
      bevelSegments: 5,
      scale: 0.28,
    });
    const giantHeart = createHeartGeometry({
      curveSegments: tier === "minimal" ? 18 : 30,
      bevelSegments: 6,
      scale: 0.72,
    });
    return { baseBox, lidBox, goldEdge, miniHeart, tagHeart, giantHeart };
  }, [tier]);

  const tagTexture = useMemo(() => createNameTagTexture(), []);

  const sparkleCount = tier === "high" ? 90 : tier === "balanced" ? 55 : 28;
  const sparkleGeo = useMemo(() => {
    const pos = new Float32Array(sparkleCount * 3);
    for (let i = 0; i < sparkleCount; i++) {
      const ang = (i / sparkleCount) * Math.PI * 2;
      const rad = 1.2 + ((i * 29) % 10) * 0.11;
      pos[i * 3] = Math.cos(ang * 3) * rad;
      pos[i * 3 + 1] = (((i * 47) % 100) / 100 - 0.35) * 2.2;
      pos[i * 3 + 2] = Math.sin(ang * 3) * rad;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, [sparkleCount]);

  useEffect(() => {
    return () => {
      geometries.baseBox.dispose();
      geometries.lidBox.dispose();
      geometries.goldEdge.dispose();
      geometries.miniHeart.dispose();
      geometries.tagHeart.dispose();
      geometries.giantHeart.dispose();
      sparkleGeo.dispose();
      tagTexture.dispose();
    };
  }, [geometries, sparkleGeo, tagTexture]);

  const isCompact = viewport.width < 5;
  const boxScale = Math.min(
    0.95,
    Math.max(0.52, Math.min(viewport.width / 4.6, viewport.height / 5.8))
  );

  useFrame((state) => {
    const cam = state.camera;
    const elapsed = state.clock.elapsedTime;

    cam.position.x = THREE.MathUtils.lerp(
      cam.position.x,
      reducedMotion ? 0 : pointer.x * 0.28,
      0.06
    );
    cam.position.y = THREE.MathUtils.lerp(
      cam.position.y,
      (isCompact ? 0.35 : 0.55) + (reducedMotion ? 0 : -pointer.y * 0.18),
      0.06
    );
    cam.position.z = THREE.MathUtils.lerp(
      cam.position.z,
      isCompact ? (viewport.height < 6 ? 7.2 : 6.6) : 5.2,
      0.06
    );
    cam.lookAt(0, isCompact ? -0.1 : 0.08, 0);

    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        (reducedMotion ? 0 : Math.sin(elapsed * 0.42) * 0.14) + pointer.x * 0.2,
        0.06
      );
      // Shrink box gently out of focus once the giant beating surprise heart takes over
      const targetGroupScale = biggestSurpriseActive ? 0.001 : boxScale;
      groupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(groupRef.current.scale.x, targetGroupScale, 0.08)
      );
      groupRef.current.visible = !biggestSurpriseActive || groupRef.current.scale.x > 0.03;
    }

    if (bowRef.current) {
      const untie = THREE.MathUtils.clamp(openProgress / 0.35, 0, 1);
      bowRef.current.scale.setScalar(Math.max(0.01, 1 - untie * 0.95));
      bowRef.current.position.y = 0.72 + untie * 0.55;
      bowRef.current.rotation.y = untie * Math.PI * 1.5;
      bowRef.current.visible = untie < 0.95;
    }

    if (lidRef.current) {
      const lidT = THREE.MathUtils.clamp((openProgress - 0.18) / 0.55, 0, 1);
      const eased = lidT * lidT * (3 - 2 * lidT);
      lidRef.current.position.y = 0.55 + eased * 0.9;
      lidRef.current.position.z = -eased * 1.1;
      lidRef.current.rotation.x = -eased * Math.PI * 0.55;
    }

    if (burstHeartsRef.current) {
      const burstT = THREE.MathUtils.clamp((openProgress - 0.26) / 0.74, 0, 1);
      burstHeartsRef.current.visible =
        isOpen && burstT > 0.02 && burstT < 0.98 && !biggestSurpriseActive;
      burstHeartsRef.current.children.forEach((child, idx) => {
        const angle = (idx / 10) * Math.PI * 2;
        const r = burstT * 1.85;
        child.position.set(
          Math.cos(angle) * r,
          0.45 + burstT * (1.9 + (idx % 3) * 0.35),
          Math.sin(angle) * r
        );
        child.rotation.y = elapsed * 2.2 + idx;
        child.scale.setScalar(Math.max(0.04, 1 - burstT * 0.75));
      });
    }

    if (sparklesRef.current && !reducedMotion) {
      sparklesRef.current.rotation.y = elapsed * 0.18;
    }

    if (petalsRef.current && !reducedMotion) {
      petalsRef.current.children.forEach((p, i) => {
        p.position.y -= 0.008;
        p.rotation.z += 0.015;
        if (p.position.y < -1.4) p.position.y = 2.0 + (i % 3) * 0.25;
      });
    }

    if (bigHeartRef.current) {
      const beat = reducedMotion
        ? 1
        : 1 + 0.09 * Math.pow(Math.max(0, Math.sin(elapsed * 3.1)), 4);
      bigHeartRef.current.scale.setScalar(beat);
      bigHeartRef.current.rotation.y = Math.sin(elapsed * 0.7) * 0.25;
    }
  });

  return (
    <group>
      {/* Floating golden sparkles */}
      <points ref={sparklesRef} geometry={sparkleGeo} position={[0, 0.35, 0]}>
        <pointsMaterial
          color="#E8C5A0"
          size={0.055}
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Floating 3D Rose Petals */}
      <group ref={petalsRef}>
        {Array.from({ length: tier === "minimal" ? 6 : 12 }).map((_, i) => (
          <mesh
            key={i}
            position={[
              Math.sin(i * 1.9) * 2.1,
              -0.8 + (i % 5) * 0.65,
              Math.cos(i * 1.3) * 1.5 - 0.3,
            ]}
            rotation={[i * 0.5, i * 0.8, i * 0.4]}
          >
            <circleGeometry args={[0.075, 7]} />
            <meshBasicMaterial
              color={i % 2 === 0 ? "#FF699E" : "#FFB7D5"}
              side={THREE.DoubleSide}
              transparent
              opacity={0.75}
            />
          </mesh>
        ))}
      </group>

      {/* Luxury Pink Gift Box */}
      <group
        ref={groupRef}
        scale={boxScale}
        position={[0, isCompact ? 0.52 : 0.32, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 8 || isOpen) return;
          onPullRibbon();
        }}
        onPointerOver={() => {
          if (!isOpen) document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        {/* Ground shadow */}
        <mesh position={[0, -0.56, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.72, 36]} />
          <meshBasicMaterial
            color="#261327"
            transparent
            opacity={0.18}
            depthWrite={false}
          />
        </mesh>

        {/* Rounded Plush Blush Box Base */}
        <mesh geometry={geometries.baseBox}>
          <meshPhysicalMaterial
            color="#FFB7D5"
            roughness={0.3}
            clearcoat={0.65}
            clearcoatRoughness={0.18}
          />
        </mesh>

        {/* Golden Trim Base & Top Collar */}
        <mesh geometry={geometries.goldEdge} position={[0, -0.47, 0]}>
          <meshStandardMaterial
            color="#E8C5A0"
            metalness={0.78}
            roughness={0.22}
          />
        </mesh>
        <mesh geometry={geometries.goldEdge} position={[0, 0.46, 0]}>
          <meshStandardMaterial
            color="#E8C5A0"
            metalness={0.78}
            roughness={0.22}
          />
        </mesh>

        {/* Satin Deep Rose Ribbons */}
        <mesh>
          <boxGeometry args={[1.66, 1.04, 0.22]} />
          <meshPhysicalMaterial
            color="#D6336C"
            roughness={0.2}
            clearcoat={0.9}
            sheen={0.9}
            sheenColor="#FFE4EF"
          />
        </mesh>
        <mesh>
          <boxGeometry args={[0.22, 1.04, 1.66]} />
          <meshPhysicalMaterial
            color="#D6336C"
            roughness={0.2}
            clearcoat={0.9}
            sheen={0.9}
            sheenColor="#FFE4EF"
          />
        </mesh>

        {/* Heart-Shaped Front Name Tag ("For Guddu") */}
        <group position={[0.38, 0.14, 0.86]} rotation={[0, 0.08, -0.14]}>
          <mesh geometry={geometries.tagHeart}>
            <meshPhysicalMaterial
              color="#FFF8FB"
              roughness={0.25}
              clearcoat={0.7}
            />
          </mesh>
          <mesh position={[0, 0.02, 0.045]}>
            <planeGeometry args={[0.36, 0.36]} />
            <meshBasicMaterial map={tagTexture} transparent />
          </mesh>
        </group>

        {/* Magical Emerging Pink Light */}
        {isOpen && (
          <mesh position={[0, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.85, 28]} />
            <meshBasicMaterial
              color="#FFF8FB"
              transparent
              opacity={0.85 * openProgress}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        )}

        {/* Hinged Luxury Lid */}
        <group ref={lidRef} position={[0, 0.55, 0]}>
          <mesh geometry={geometries.lidBox}>
            <meshPhysicalMaterial
              color="#FFC8DF"
              roughness={0.28}
              clearcoat={0.7}
            />
          </mesh>
          <mesh>
            <boxGeometry args={[1.76, 0.25, 0.22]} />
            <meshPhysicalMaterial
              color="#D6336C"
              roughness={0.2}
              clearcoat={0.9}
            />
          </mesh>
          <mesh>
            <boxGeometry args={[0.22, 0.25, 1.76]} />
            <meshPhysicalMaterial
              color="#D6336C"
              roughness={0.2}
              clearcoat={0.9}
            />
          </mesh>
        </group>

        {/* Multi-Loop Satin Bow with Golden Knot */}
        <group ref={bowRef} position={[0, 0.72, 0]}>
          <mesh position={[-0.24, 0.08, 0]} rotation={[0.1, 0, 0.42]}>
            <torusGeometry args={[0.2, 0.06, 14, 28]} />
            <meshPhysicalMaterial
              color="#D6336C"
              roughness={0.18}
              clearcoat={0.95}
            />
          </mesh>
          <mesh position={[0.24, 0.08, 0]} rotation={[0.1, 0, -0.42]}>
            <torusGeometry args={[0.2, 0.06, 14, 28]} />
            <meshPhysicalMaterial
              color="#D6336C"
              roughness={0.18}
              clearcoat={0.95}
            />
          </mesh>
          <mesh position={[0, 0.08, -0.2]} rotation={[0.45, 0, 0]}>
            <torusGeometry args={[0.16, 0.05, 12, 24]} />
            <meshPhysicalMaterial
              color="#FF699E"
              roughness={0.2}
              clearcoat={0.9}
            />
          </mesh>
          <mesh position={[0, 0.08, 0.2]} rotation={[-0.45, 0, 0]}>
            <torusGeometry args={[0.16, 0.05, 12, 24]} />
            <meshPhysicalMaterial
              color="#FF699E"
              roughness={0.2}
              clearcoat={0.9}
            />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <sphereGeometry args={[0.095, 16, 16]} />
            <meshStandardMaterial
              color="#E8C5A0"
              metalness={0.78}
              roughness={0.2}
            />
          </mesh>
        </group>

        {/* Bursting Heart Particles */}
        <group ref={burstHeartsRef} visible={false}>
          {Array.from({ length: 10 }).map((_, idx) => (
            <mesh key={idx} geometry={geometries.miniHeart}>
              <meshPhysicalMaterial
                color={idx % 2 === 0 ? "#FF699E" : "#E8C5A0"}
                emissive="#FFB7D5"
                emissiveIntensity={0.65}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Giant Beating 3D Heart + Heart Fireworks during The Biggest Surprise */}
      {biggestSurpriseActive && (
        <group position={[0, isCompact ? 0.85 : 0.7, 0]}>
          <mesh ref={bigHeartRef} geometry={geometries.giantHeart}>
            <meshPhysicalMaterial
              color="#FF699E"
              emissive="#D6336C"
              emissiveIntensity={0.45}
              roughness={0.14}
              clearcoat={1}
              transmission={0.35}
              thickness={0.7}
            />
          </mesh>
        </group>
      )}

      <Fireworks3D
        active={biggestSurpriseActive}
        tier={tier}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

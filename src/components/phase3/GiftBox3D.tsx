"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { createHeartGeometry } from "@/lib/three/heartGeometry";
import type { RoseReason } from "@/types/phase3";
import type { PerformanceTier, PointerOffset } from "@/types/universe";

export interface GiftBox3DProps {
  isOpen: boolean;
  openProgress: number; // 0..1
  roses: RoseReason[];
  selectedRoseId: string | null;
  pointer: PointerOffset;
  tier: PerformanceTier;
  reducedMotion: boolean;
  onPullRibbon: () => void;
  onSelectRose: (rose: RoseReason) => void;
}

export function GiftBox3D({
  isOpen,
  openProgress,
  roses,
  selectedRoseId,
  pointer,
  tier,
  reducedMotion,
  onPullRibbon,
  onSelectRose,
}: GiftBox3DProps) {
  const { viewport } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const bowRef = useRef<THREE.Group>(null);
  const bouquetRef = useRef<THREE.Group>(null);
  const burstHeartsRef = useRef<THREE.Group>(null);

  const miniHeartGeo = useMemo(
    () =>
      createHeartGeometry({
        curveSegments: tier === "minimal" ? 14 : 20,
        bevelSegments: 4,
        scale: 0.14,
      }),
    [tier]
  );

  useEffect(() => {
    return () => {
      miniHeartGeo.dispose();
    };
  }, [miniHeartGeo]);

  const boxScale = Math.min(1.05, Math.max(0.66, viewport.width / 4.2));

  useFrame((state) => {
    const cam = state.camera;
    const elapsed = state.clock.elapsedTime;

    cam.position.x = THREE.MathUtils.lerp(
      cam.position.x,
      reducedMotion ? 0 : pointer.x * 0.3,
      0.06
    );
    cam.position.y = THREE.MathUtils.lerp(
      cam.position.y,
      0.65 + (reducedMotion ? 0 : -pointer.y * 0.2),
      0.06
    );
    cam.position.z = THREE.MathUtils.lerp(
      cam.position.z,
      viewport.width < 5 ? 6.0 : 4.8,
      0.06
    );
    cam.lookAt(0, 0.25, 0);

    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        (reducedMotion ? 0 : Math.sin(elapsed * 0.4) * 0.16) + pointer.x * 0.22,
        0.06
      );
    }

    // 0..0.35: Satin bow unties; 0.2..0.75: Lid lifts & opens; 0.4..1.0: Roses rise
    if (bowRef.current) {
      const untie = THREE.MathUtils.clamp(openProgress / 0.35, 0, 1);
      bowRef.current.scale.setScalar(Math.max(0.01, 1 - untie * 0.95));
      bowRef.current.position.y = 0.72 + untie * 0.45;
      bowRef.current.rotation.y = untie * Math.PI;
      bowRef.current.visible = untie < 0.96;
    }

    if (lidRef.current) {
      const lidT = THREE.MathUtils.clamp((openProgress - 0.18) / 0.55, 0, 1);
      const eased = lidT * lidT * (3 - 2 * lidT);
      lidRef.current.position.y = 0.56 + eased * 0.85;
      lidRef.current.position.z = -eased * 1.15;
      lidRef.current.rotation.x = -eased * Math.PI * 0.52;
    }

    if (bouquetRef.current) {
      const riseT = THREE.MathUtils.clamp((openProgress - 0.38) / 0.62, 0, 1);
      const eased = 1 - Math.pow(1 - riseT, 2.2);
      bouquetRef.current.position.y = -0.15 + eased * 0.92;
      bouquetRef.current.scale.setScalar(0.1 + eased * 0.9);
      bouquetRef.current.visible = riseT > 0.02;
    }

    if (burstHeartsRef.current) {
      const burstT = THREE.MathUtils.clamp((openProgress - 0.3) / 0.7, 0, 1);
      burstHeartsRef.current.visible = isOpen && burstT > 0.02 && burstT < 0.98;
      burstHeartsRef.current.children.forEach((child, idx) => {
        const angle = (idx / 8) * Math.PI * 2;
        const r = burstT * 1.65;
        child.position.set(
          Math.cos(angle) * r,
          0.45 + burstT * (1.8 + (idx % 3) * 0.35),
          Math.sin(angle) * r
        );
        child.rotation.y = elapsed * 2 + idx;
        child.scale.setScalar(Math.max(0.05, 1 - burstT * 0.75));
      });
    }
  });

  return (
    <group ref={groupRef} scale={boxScale} position={[0, -0.15, 0]}>
      {/* Soft shadow */}
      <mesh position={[0, -0.58, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.65, 32]} />
        <meshBasicMaterial color="#261327" transparent opacity={0.18} depthWrite={false} />
      </mesh>

      {/* Pink Gift Box Base */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1.65, 1.08, 1.65]} />
        <meshPhysicalMaterial
          color="#FFB7D5"
          roughness={0.35}
          clearcoat={0.55}
        />
      </mesh>

      {/* Golden decorative trim + Satin Ribbon bands */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1.68, 1.09, 0.22]} />
        <meshPhysicalMaterial color="#D6336C" roughness={0.25} clearcoat={0.85} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.22, 1.09, 1.68]} />
        <meshPhysicalMaterial color="#D6336C" roughness={0.25} clearcoat={0.85} />
      </mesh>
      <mesh position={[0, -0.5, 0]}>
        <boxGeometry args={[1.7, 0.06, 1.7]} />
        <meshStandardMaterial color="#E8C5A0" metalness={0.72} roughness={0.24} />
      </mesh>

      {/* Pink emerging light glow */}
      {isOpen && (
        <mesh position={[0, 0.56, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.75, 24]} />
          <meshBasicMaterial
            color="#FFF8FB"
            transparent
            opacity={0.75 * openProgress}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}

      {/* Hinged / Lifting Lid */}
      <group ref={lidRef} position={[0, 0.56, 0]}>
        <mesh>
          <boxGeometry args={[1.76, 0.22, 1.76]} />
          <meshPhysicalMaterial color="#FFC8DF" roughness={0.3} clearcoat={0.6} />
        </mesh>
        <mesh>
          <boxGeometry args={[1.78, 0.23, 0.22]} />
          <meshPhysicalMaterial color="#D6336C" roughness={0.24} clearcoat={0.85} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.22, 0.23, 1.78]} />
          <meshPhysicalMaterial color="#D6336C" roughness={0.24} clearcoat={0.85} />
        </mesh>
      </group>

      {/* Interactive Satin Bow */}
      <group
        ref={bowRef}
        position={[0, 0.72, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 8) return;
          onPullRibbon();
        }}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <mesh position={[-0.22, 0.08, 0]} rotation={[0, 0, 0.4]}>
          <torusGeometry args={[0.18, 0.055, 12, 24]} />
          <meshPhysicalMaterial color="#D6336C" roughness={0.22} clearcoat={0.9} />
        </mesh>
        <mesh position={[0.22, 0.08, 0]} rotation={[0, 0, -0.4]}>
          <torusGeometry args={[0.18, 0.055, 12, 24]} />
          <meshPhysicalMaterial color="#D6336C" roughness={0.22} clearcoat={0.9} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <sphereGeometry args={[0.09, 14, 14]} />
          <meshStandardMaterial color="#E8C5A0" metalness={0.7} roughness={0.22} />
        </mesh>
      </group>

      {/* Interactive Bouquet of Virtual Roses */}
      <group ref={bouquetRef} position={[0, -0.15, 0]} visible={false}>
        {roses.map((rose, idx) => {
          const angle = (idx / roses.length) * Math.PI * 2;
          const r = idx === 0 ? 0 : 0.46;
          const rx = Math.cos(angle) * r;
          const rz = Math.sin(angle) * r;
          const isSelected = selectedRoseId === rose.id;
          return (
            <group
              key={rose.id}
              position={[rx, idx === 0 ? 0.2 : 0.08, rz]}
              scale={isSelected ? 1.25 : 1}
              onClick={(e) => {
                e.stopPropagation();
                if (e.delta > 8) return;
                onSelectRose(rose);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                document.body.style.cursor = "auto";
              }}
            >
              <mesh position={[0, -0.25, 0]}>
                <cylinderGeometry args={[0.018, 0.018, 0.55, 8]} />
                <meshStandardMaterial color="#4B7759" roughness={0.7} />
              </mesh>
              <mesh>
                <dodecahedronGeometry args={[0.16, 1]} />
                <meshPhysicalMaterial
                  color={isSelected ? "#FF699E" : "#D6336C"}
                  emissive="#FF699E"
                  emissiveIntensity={isSelected ? 0.55 : 0.22}
                  roughness={0.3}
                  clearcoat={0.5}
                />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Flying Heart Particles */}
      <group ref={burstHeartsRef} visible={false}>
        {Array.from({ length: 8 }).map((_, idx) => (
          <mesh key={idx} geometry={miniHeartGeo}>
            <meshPhysicalMaterial
              color={idx % 2 === 0 ? "#FF699E" : "#E8C5A0"}
              emissive="#FFB7D5"
              emissiveIntensity={0.6}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  X,
  ZoomIn,
  ZoomOut,
  Mail,
  Sparkles,
  Maximize2,
} from "lucide-react";
import type { MemoryPhoto, QuotesContent } from "@/types/content";
import type { PerformanceTier, PointerOffset } from "@/types/universe";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

/**
 * Generates a subtle warm cotton-paper CanvasTexture for Polaroid borders.
 */
function createPaperTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#FFF8FB";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      const x = (i * 73) % 256;
      const y = (i * 139) % 256;
      ctx.fillStyle =
        i % 2 === 0 ? "rgba(232,197,160,0.08)" : "rgba(255,183,213,0.07)";
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an elegant fallback CanvasTexture if a photo fails to load.
 */
function createFallbackPhotoTexture(title: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, "#FFE4EF");
    grad.addColorStop(0.6, "#FFB7D5");
    grad.addColorStop(1, "#FF699E");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = "rgba(255, 248, 251, 0.85)";
    ctx.font = "italic 28px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(title, 256, 246);
    ctx.font = "14px sans-serif";
    ctx.fillStyle = "rgba(38, 19, 39, 0.65)";
    ctx.fillText("Memory Placeholder", 256, 282);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface PolaroidMeshProps {
  memory: MemoryPhoto;
  index: number;
  activeIndex: number;
  selectedId: string | null;
  paperTexture: THREE.CanvasTexture;
  pointer: PointerOffset;
  reducedMotion: boolean;
  onSelect: (memory: MemoryPhoto) => void;
}

function PolaroidFrame3D({
  memory,
  index,
  activeIndex,
  selectedId,
  paperTexture,
  pointer,
  reducedMotion,
  onSelect,
}: PolaroidMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const paperMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const photoMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const [hovered, setHovered] = useState(false);
  const [photoTex, setPhotoTex] = useState<THREE.Texture | null>(null);

  // Lazy-load image texture & fall back gracefully on error
  useEffect(() => {
    let cancelled = false;
    let activeTexture: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();
    loader.setWithCredentials(true);

    loader.load(
      memory.src,
      (loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.needsUpdate = true;
        activeTexture = loaded;
        setPhotoTex(loaded);
      },
      undefined,
      () => {
        if (cancelled) return;
        const fallback = createFallbackPhotoTexture(memory.title);
        activeTexture = fallback;
        setPhotoTex(fallback);
      }
    );

    return () => {
      cancelled = true;
      activeTexture?.dispose();
    };
  }, [memory.src, memory.title]);

  // Preserve original aspect ratio inside Polaroid frame (never crop faces)
  const dims = useMemo(() => {
    const ratio = Math.max(0.42, Math.min(1.75, memory.aspectRatio || 1));
    const maxDim = 1.48;
    const photoW = ratio >= 1 ? maxDim : maxDim * ratio;
    const photoH = ratio >= 1 ? maxDim / ratio : maxDim;
    const padSide = 0.12;
    const padTop = 0.12;
    const padBottom = 0.34;
    return {
      photoW,
      photoH,
      frameW: photoW + padSide * 2,
      frameH: photoH + padTop + padBottom,
      photoOffsetY: (padBottom - padTop) * 0.5,
    };
  }, [memory.aspectRatio]);

  const isSelected = selectedId === memory.id;
  const hasSelection = selectedId !== null;

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const elapsed = state.clock.elapsedTime;

    const deltaIdx = index - activeIndex;
    const baseX = deltaIdx * 2.45;
    const depthArc = -Math.abs(deltaIdx) * 0.85 - (index % 2) * 0.25;
    const baseY =
      (index % 2 === 0 ? 0.18 : -0.16) +
      (reducedMotion ? 0 : Math.sin(elapsed * 0.9 + index * 1.4) * 0.08);

    const targetX = isSelected ? 0 : baseX;
    const targetY = isSelected ? 0.08 : baseY;
    const targetZ = isSelected ? 2.4 : depthArc;

    group.position.x = THREE.MathUtils.lerp(group.position.x, targetX, 0.08);
    group.position.y = THREE.MathUtils.lerp(group.position.y, targetY, 0.08);
    group.position.z = THREE.MathUtils.lerp(group.position.z, targetZ, 0.08);

    const tiltZ = isSelected
      ? 0
      : (index % 2 === 0 ? -0.05 : 0.05) + deltaIdx * -0.03;
    const tiltY = isSelected
      ? pointer.x * 0.08
      : -deltaIdx * 0.16 + pointer.x * 0.16;
    const tiltX = isSelected
      ? -pointer.y * 0.06
      : (hovered ? -0.06 : 0) - pointer.y * 0.12;

    group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, tiltZ, 0.08);
    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, tiltY, 0.08);
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, tiltX, 0.08);

    const targetScale = isSelected ? 1.12 : hovered ? 1.05 : 1;
    group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, targetScale, 0.1));

    const targetOpacity = hasSelection ? (isSelected ? 1 : 0.2) : 1;
    if (paperMatRef.current) {
      paperMatRef.current.opacity = THREE.MathUtils.lerp(
        paperMatRef.current.opacity,
        targetOpacity,
        0.1
      );
    }
    if (photoMatRef.current) {
      photoMatRef.current.opacity = THREE.MathUtils.lerp(
        photoMatRef.current.opacity,
        targetOpacity,
        0.1
      );
    }
  });

  return (
    <group
      ref={groupRef}
      position={[(index - activeIndex) * 2.45, 0, -Math.abs(index - activeIndex) * 0.85]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 8) return;
        onSelect(memory);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      {/* Soft shadow plane */}
      <mesh position={[0.05, -0.07, -0.04]}>
        <planeGeometry args={[dims.frameW + 0.12, dims.frameH + 0.12]} />
        <meshBasicMaterial
          color="#261327"
          transparent
          opacity={hasSelection && !isSelected ? 0.04 : 0.16}
          depthWrite={false}
        />
      </mesh>

      {/* Textured Polaroid paper frame */}
      <mesh>
        <boxGeometry args={[dims.frameW, dims.frameH, 0.032]} />
        <meshStandardMaterial
          ref={paperMatRef}
          map={paperTexture}
          color="#FFF8FB"
          roughness={0.82}
          metalness={0.02}
          transparent
          opacity={1}
        />
      </mesh>

      {/* Photograph plane preserving original aspect ratio */}
      <mesh position={[0, dims.photoOffsetY, 0.018]}>
        <planeGeometry args={[dims.photoW, dims.photoH]} />
        <meshBasicMaterial
          key={photoTex ? photoTex.uuid : "pending"}
          ref={photoMatRef}
          map={photoTex}
          color={photoTex ? "#FFFFFF" : "#FFE4EF"}
          transparent
          opacity={1}
        />
      </mesh>

      {/* Small golden accent pin at top of Polaroid */}
      <mesh position={[0, dims.frameH * 0.5 - 0.05, 0.022]}>
        <sphereGeometry args={[0.032, 12, 12]} />
        <meshStandardMaterial
          color="#E8C5A0"
          metalness={0.6}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

export interface MemoryGallery3DProps {
  memories: MemoryPhoto[];
  activeIndex: number;
  selectedId: string | null;
  pointer: PointerOffset;
  tier: PerformanceTier;
  reducedMotion: boolean;
  onSelect: (memory: MemoryPhoto) => void;
}

export function MemoryGallery3D({
  memories,
  activeIndex,
  selectedId,
  pointer,
  tier,
  reducedMotion,
  onSelect,
}: MemoryGallery3DProps) {
  const { viewport } = useThree();
  const ribbonRef = useRef<THREE.Mesh>(null);
  const paperTexture = useMemo(() => createPaperTexture(), []);

  useEffect(() => {
    return () => {
      paperTexture.dispose();
    };
  }, [paperTexture]);

  // Flowing pink silk ribbon weaving behind the Polaroids
  const ribbonGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-9, -1.3, -3.6),
      new THREE.Vector3(-4, 1.4, -2.8),
      new THREE.Vector3(0, -0.9, -2.6),
      new THREE.Vector3(4.5, 1.5, -3.1),
      new THREE.Vector3(9, -1.1, -3.8),
    ]);
    return new THREE.TubeGeometry(curve, tier === "minimal" ? 32 : 64, 0.045, 8, false);
  }, [tier]);

  useEffect(() => {
    return () => {
      ribbonGeometry.dispose();
    };
  }, [ribbonGeometry]);

  // Responsive camera framing accounting for both portrait width and short screens
  useFrame((state) => {
    const cam = state.camera;
    const elapsed = state.clock.elapsedTime;
    const isNarrow = viewport.width < 5;
    const shortBoost = viewport.height < 6 ? 0.65 : 0;
    const baseZ = (selectedId ? (isNarrow ? 6.4 : 5.5) : isNarrow ? 6.6 : 5.4) + shortBoost;

    cam.position.x = THREE.MathUtils.lerp(
      cam.position.x,
      reducedMotion ? 0 : pointer.x * 0.35,
      0.06
    );
    cam.position.y = THREE.MathUtils.lerp(
      cam.position.y,
      0.05 + (reducedMotion ? 0 : -pointer.y * 0.22),
      0.06
    );
    cam.position.z = THREE.MathUtils.lerp(cam.position.z, baseZ, 0.08);
    cam.lookAt(0, 0, 0);

    if (ribbonRef.current && !reducedMotion) {
      ribbonRef.current.position.y = Math.sin(elapsed * 0.55) * 0.14;
    }
  });

  return (
    <group>
      <mesh ref={ribbonRef} geometry={ribbonGeometry}>
        <meshPhysicalMaterial
          color="#FFB7D5"
          emissive="#FF699E"
          emissiveIntensity={0.28}
          roughness={0.25}
          clearcoat={0.8}
          transparent
          opacity={0.55}
        />
      </mesh>

      {memories.map((memory, idx) => (
        <PolaroidFrame3D
          key={memory.id}
          memory={memory}
          index={idx}
          activeIndex={activeIndex}
          selectedId={selectedId}
          paperTexture={paperTexture}
          pointer={pointer}
          reducedMotion={reducedMotion}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}

export interface MemoryGalleryOverlayProps {
  memories: MemoryPhoto[];
  quotes: QuotesContent;
  activeIndex: number;
  selectedMemory: MemoryPhoto | null;
  webglSupported: boolean;
  onActiveIndexChange: (index: number) => void;
  onSelectMemory: (memory: MemoryPhoto | null) => void;
  onContinueToLetter: () => void;
}

export function MemoryGalleryOverlay({
  memories,
  quotes,
  activeIndex,
  selectedMemory,
  webglSupported,
  onActiveIndexChange,
  onSelectMemory,
  onContinueToLetter,
}: MemoryGalleryOverlayProps) {
  const [zoom, setZoom] = useState(1);
  const [secretRevealed, setSecretRevealed] = useState(false);
  const [heartBurstId, setHeartBurstId] = useState(0);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const dragStartXRef = useRef<number | null>(null);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef(1);
  const lastTapAtRef = useRef(0);

  const count = memories.length;
  const activeMemory = memories[activeIndex] ?? memories[0];

  const goPrev = useCallback(() => {
    onActiveIndexChange((activeIndex - 1 + count) % count);
  }, [activeIndex, count, onActiveIndexChange]);

  const goNext = useCallback(() => {
    onActiveIndexChange((activeIndex + 1) % count);
  }, [activeIndex, count, onActiveIndexChange]);

  const openMemory = useCallback(
    (mem: MemoryPhoto) => {
      setZoom(1);
      setSecretRevealed(false);
      onSelectMemory(mem);
    },
    [onSelectMemory]
  );

  const closeMemory = useCallback(() => {
    setZoom(1);
    setSecretRevealed(false);
    onSelectMemory(null);
  }, [onSelectMemory]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (selectedMemory) {
        if (e.key === "Escape") closeMemory();
        return;
      }
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeMemory, goNext, goPrev, selectedMemory]);

  // Swipe / drag navigation across the 3D gallery (works over both Canvas and overlay)
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (selectedMemory) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, input, a")) return;
      dragStartXRef.current = e.clientX;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (selectedMemory || dragStartXRef.current === null) return;
      const dx = e.clientX - dragStartXRef.current;
      dragStartXRef.current = null;
      if (Math.abs(dx) > 42) {
        if (dx < 0) goNext();
        else goPrev();
      }
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [goNext, goPrev, selectedMemory]);

  const triggerDoubleTapHearts = useCallback(() => {
    setHeartBurstId((id) => id + 1);
  }, []);

  // Pinch-to-zoom & double-tap heart burst handlers for fullscreen preview on mobile
  const handlePreviewTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = zoom;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapAtRef.current < 310) {
        triggerDoubleTapHearts();
        setZoom((z) => (z > 1.1 ? 1 : 1.75));
        lastTapAtRef.current = 0;
      } else {
        lastTapAtRef.current = now;
      }
    }
  };

  const handlePreviewTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const nextZoom = Math.max(
        1,
        Math.min(3, pinchStartZoomRef.current * (dist / pinchStartDistRef.current))
      );
      setZoom(nextZoom);
    }
  };

  const handlePreviewTouchEnd = () => {
    pinchStartDistRef.current = null;
  };

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7 }}
      className="pointer-events-none relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] select-none"
      aria-label="Our Memory Universe Gallery"
    >
      {/* Header */}
      <header className="text-center max-w-lg pointer-events-none shrink-0">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#D6336C]/80 font-semibold">
          Chapter II • Memories
        </span>
        <h2 className="mt-1 font-serif text-[clamp(1.45rem,5.5vw,2.25rem)] font-medium text-[#261327] leading-tight">
          {quotes.galleryTitle}
        </h2>
        <p className="mt-1 font-sans text-xs sm:text-sm text-[#261327]/70">
          Swipe or drag to explore • Tap any photograph to step closer
        </p>
      </header>

      {/* Center Stage Spacer for 3D Polaroids or Non-WebGL 2D Fallback */}
      <div className="flex-1 min-h-[170px] sm:min-h-[220px] w-full flex items-center justify-center">
        {!webglSupported && activeMemory && (
          <div className="pointer-events-auto my-2 w-full max-w-md flex flex-col items-center">
            <motion.button
              type="button"
              key={activeMemory.id}
              initial={{ opacity: 0, scale: 0.96, rotate: -1.5 }}
              animate={{ opacity: 1, scale: 1, rotate: activeIndex % 2 === 0 ? -1 : 1 }}
              onClick={() => openMemory(activeMemory)}
              className="bg-[#FFF8FB] p-3 pb-5 rounded-md shadow-2xl border border-[#FFB7D5]/60 cursor-pointer hover:scale-[1.02] transition-transform max-w-[270px] w-full"
            >
              <div className="w-full overflow-hidden rounded-sm bg-[#FFE4EF] flex items-center justify-center">
                {!failedSrcs[activeMemory.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeMemory.src}
                    alt={activeMemory.title}
                    onError={() =>
                      setFailedSrcs((prev) => ({ ...prev, [activeMemory.id]: true }))
                    }
                    className="w-full max-h-56 object-contain"
                  />
                ) : (
                  <div className="py-16 px-4 text-center font-serif italic text-[#D6336C]">
                    {activeMemory.title}
                  </div>
                )}
              </div>
              <p className="mt-3 font-script text-2xl text-[#D6336C]">
                {activeMemory.title}
              </p>
              <p className="font-sans text-[11px] text-[#261327]/65">
                {activeMemory.date}
              </p>
            </motion.button>
          </div>
        )}
      </div>

      {/* Active Memory Quick Info + Navigation Controls */}
      <div className="pointer-events-auto w-full max-w-2xl flex flex-col items-center gap-4 mt-auto">
        {activeMemory && (
          <div className="liquid-glass-light rounded-3xl px-5 py-3.5 sm:px-7 sm:py-4 w-full max-w-lg flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photograph"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/50 text-[#D6336C] hover:bg-white/80 active:scale-90 transition-all cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => openMemory(activeMemory)}
              className="min-w-0 min-h-[44px] flex-1 text-center cursor-pointer group"
            >
              <div className="flex items-center justify-center gap-1.5">
                <span className="font-serif text-base sm:text-lg font-medium text-[#261327] truncate">
                  {activeMemory.title}
                </span>
                <Maximize2 className="w-3.5 h-3.5 text-[#D6336C]/70 group-hover:scale-110 transition-transform shrink-0" />
              </div>
              <p className="font-sans text-[11px] text-[#D6336C]/85">
                {activeMemory.date} • {activeIndex + 1} / {count}
              </p>
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next photograph"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/50 text-[#D6336C] hover:bg-white/80 active:scale-90 transition-all cursor-pointer shrink-0"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Dots */}
        <div className="flex items-center gap-2" role="tablist" aria-label="Memory dots">
          {memories.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={idx === activeIndex}
              aria-label={`View memory ${idx + 1}: ${m.title}`}
              onClick={() => onActiveIndexChange(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === activeIndex
                  ? "w-6 bg-[#D6336C]"
                  : "w-2 bg-[#D6336C]/30 hover:bg-[#D6336C]/55"
              }`}
            />
          ))}
        </div>

        <MagneticButton
          type="button"
          onClick={onContinueToLetter}
          className="liquid-glass-light min-h-[46px] inline-flex items-center gap-2.5 rounded-full px-7 py-3 text-sm sm:text-base font-sans font-semibold text-[#D6336C] shadow-[0_14px_38px_rgba(214,51,108,0.22)] hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
        >
          <Mail className="w-4 h-4" />
          <span>To My Dearest Guddu 💌</span>
        </MagneticButton>
      </div>

      {/* Fullscreen Photograph Preview with Soft Background Blur & Pinch-to-Zoom */}
      <AnimatePresence>
        {selectedMemory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            onClick={closeMemory}
            className="pointer-events-auto fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 bg-[#261327]/70 backdrop-blur-md overflow-y-auto"
            style={{
              paddingTop: "max(1rem, env(safe-area-inset-top))",
              paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
            }}
            role="dialog"
            aria-modal="true"
            aria-label={selectedMemory.title}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl rounded-[28px] bg-[#FFF8FB] p-4 sm:p-6 shadow-2xl border border-[#FFB7D5]/60 text-[#261327] my-auto"
            >
              {/* Top Controls: Zoom + Close */}
              <div className="flex items-center justify-between mb-3">
                <span className="font-sans text-[11px] uppercase tracking-[0.2em] text-[#D6336C]/85 font-semibold">
                  {selectedMemory.date}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.4).toFixed(1))))}
                    aria-label="Zoom out"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#FFE4EF] text-[#D6336C] hover:bg-[#FFB7D5]/60 cursor-pointer"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3, Number((z + 0.4).toFixed(1))))}
                    aria-label="Zoom in"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#FFE4EF] text-[#D6336C] hover:bg-[#FFB7D5]/60 cursor-pointer"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={closeMemory}
                    aria-label="Close photograph preview"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#FFE4EF] text-[#261327] hover:bg-[#FFB7D5]/60 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Uncropped Photograph Frame with Pinch-to-Zoom & Double-Tap Heart Burst */}
              <div
                onTouchStart={handlePreviewTouchStart}
                onTouchMove={handlePreviewTouchMove}
                onTouchEnd={handlePreviewTouchEnd}
                onDoubleClick={() => {
                  triggerDoubleTapHearts();
                  setZoom((z) => (z > 1.1 ? 1 : 2));
                }}
                className="relative w-full max-h-[52dvh] overflow-auto rounded-2xl bg-[#FFE4EF]/45 flex items-center justify-center touch-pan-x touch-pan-y"
              >
                {heartBurstId > 0 && (
                  <motion.div
                    key={heartBurstId}
                    initial={{ opacity: 0.95, scale: 0.6 }}
                    animate={{ opacity: 0, scale: 1.55 }}
                    transition={{ duration: 0.75, ease: "easeOut" }}
                    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-2"
                    aria-hidden="true"
                  >
                    <Heart className="w-12 h-12 text-[#FF699E] fill-[#FF699E] drop-shadow-lg" />
                    <Sparkles className="w-6 h-6 text-[#E8C5A0]" />
                  </motion.div>
                )}
                {!failedSrcs[selectedMemory.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedMemory.src}
                    alt={selectedMemory.title}
                    onError={() =>
                      setFailedSrcs((prev) => ({
                        ...prev,
                        [selectedMemory.id]: true,
                      }))
                    }
                    style={{
                      transform: `scale(${zoom})`,
                      transformOrigin: "center center",
                    }}
                    className="max-h-[50dvh] w-auto object-contain transition-transform duration-150 select-none"
                  />
                ) : (
                  <div className="py-20 px-6 text-center font-serif italic text-xl text-[#D6336C]">
                    {selectedMemory.title}
                  </div>
                )}
              </div>

              {/* Handwritten Caption, Personal Message & Hidden Secret Heart */}
              <div className="mt-4 text-center px-2">
                <h3 className="font-script text-3xl sm:text-4xl text-[#D6336C]">
                  {selectedMemory.caption}
                </h3>
                <p className="mt-2 font-sans text-xs sm:text-sm text-[#261327]/80 leading-relaxed">
                  {selectedMemory.description}
                </p>

                {selectedMemory.hiddenMessage && (
                  <div className="mt-4 flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => setSecretRevealed((prev) => !prev)}
                      aria-expanded={secretRevealed}
                      className="inline-flex items-center gap-2 rounded-full bg-[#FFE4EF] px-4 py-1.5 text-xs font-sans font-medium text-[#D6336C] hover:bg-[#FFB7D5]/60 active:scale-95 transition-all cursor-pointer"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 text-[#D6336C] transition-transform ${
                          secretRevealed
                            ? "fill-[#FF699E] scale-125"
                            : "animate-pulse fill-[#FF699E]/35"
                        }`}
                      />
                      <span>
                        {secretRevealed
                          ? "Hide little secret"
                          : "Tap heart for a hidden note"}
                      </span>
                    </button>

                    <AnimatePresence>
                      {secretRevealed && (
                        <motion.p
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="mt-2.5 inline-flex items-center gap-1.5 font-serif italic text-sm text-[#D6336C] bg-[#FFE4EF]/65 px-4 py-2 rounded-2xl"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#E8C5A0] shrink-0" />
                          <span>{selectedMemory.hiddenMessage}</span>
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

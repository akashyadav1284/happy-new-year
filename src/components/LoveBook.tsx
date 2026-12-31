"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Mail,
  BookOpen,
  Flower2,
  Sparkles,
} from "lucide-react";
import type { MemoryPhoto, QuotesContent } from "@/types/content";
import type { PerformanceTier, PointerOffset } from "@/types/universe";
import { createHeartGeometry } from "@/lib/three/heartGeometry";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

/**
 * Generates a luxury blush-pink leather cover CanvasTexture with embossed gold text.
 */
function createLeatherCoverTexture(
  title: string,
  years: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 768, 1024);
    grad.addColorStop(0, "#FFD4E5");
    grad.addColorStop(0.5, "#FFB7D5");
    grad.addColorStop(1, "#F39DC1");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 1024);

    // Subtle leather grain speckles
    for (let i = 0; i < 6500; i++) {
      const x = (i * 197) % 768;
      const y = (i * 313) % 1024;
      ctx.fillStyle =
        i % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(180,45,95,0.06)";
      ctx.fillRect(x, y, 2, 2);
    }

    // Embossed champagne-gold double border
    ctx.strokeStyle = "#E8C5A0";
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, 684, 940);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(56, 56, 656, 912);

    // Embossed gold title
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(120, 40, 70, 0.28)";
    ctx.font = "italic 60px Georgia, serif";
    ctx.fillText(title, 386, 362);

    ctx.fillStyle = "#E8C5A0";
    ctx.fillText(title, 384, 360);

    // Years subtitle
    ctx.fillStyle = "#FFF8FB";
    ctx.font = "600 28px sans-serif";
    ctx.fillText(years, 384, 435);

    // Bottom delicate flourish
    ctx.strokeStyle = "rgba(232, 197, 160, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(260, 780);
    ctx.lineTo(508, 780);
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 248, 251, 0.85)";
    ctx.font = "italic 22px Georgia, serif";
    ctx.fillText("The Book of Us", 384, 825);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawScrapbookPageCanvas(
  canvas: HTMLCanvasElement,
  memory: MemoryPhoto,
  pageNumber: number,
  img: HTMLImageElement | null
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Warm paper background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#FFF9FC");
  bg.addColorStop(1, "#FFEFF5");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Paper fibers
  for (let i = 0; i < 1800; i++) {
    const x = (i * 173) % w;
    const y = (i * 251) % h;
    ctx.fillStyle = "rgba(214, 51, 108, 0.03)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Spine shading
  const spineGrad = ctx.createLinearGradient(0, 0, 48, 0);
  spineGrad.addColorStop(0, "rgba(38, 19, 39, 0.14)");
  spineGrad.addColorStop(1, "rgba(38, 19, 39, 0)");
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, 48, h);

  // Pressed flower doodle top-right
  ctx.save();
  ctx.translate(w - 86, 86);
  ctx.strokeStyle = "rgba(214, 51, 108, 0.35)";
  ctx.lineWidth = 2;
  for (let p = 0; p < 5; p++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(0, -16, 7, 14, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 183, 213, 0.45)";
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#E8C5A0";
  ctx.fill();
  ctx.restore();

  // Photo frame preserving original aspect ratio
  const boxMaxW = w - 160;
  const boxMaxH = 380;
  const ratio = memory.aspectRatio || 1;
  let drawW = boxMaxW;
  let drawH = drawW / ratio;
  if (drawH > boxMaxH) {
    drawH = boxMaxH;
    drawW = drawH * ratio;
  }
  const photoX = (w - drawW) / 2;
  const photoY = 115 + (boxMaxH - drawH) / 2;

  // Photo shadow & Polaroid border
  ctx.fillStyle = "rgba(38, 19, 39, 0.1)";
  ctx.fillRect(photoX - 10, photoY - 8, drawW + 28, drawH + 34);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(photoX - 14, photoY - 14, drawW + 28, drawH + 28);

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, photoX, photoY, drawW, drawH);
  } else {
    const pGrad = ctx.createLinearGradient(photoX, photoY, photoX + drawW, photoY + drawH);
    pGrad.addColorStop(0, "#FFE4EF");
    pGrad.addColorStop(1, "#FFB7D5");
    ctx.fillStyle = pGrad;
    ctx.fillRect(photoX, photoY, drawW, drawH);
  }

  // Decorative washi tape strips at top corners
  ctx.save();
  ctx.translate(photoX + 18, photoY - 10);
  ctx.rotate(-0.22);
  ctx.fillStyle = "rgba(232, 197, 160, 0.72)";
  ctx.fillRect(-34, -10, 68, 20);
  ctx.restore();

  ctx.save();
  ctx.translate(photoX + drawW - 18, photoY - 10);
  ctx.rotate(0.24);
  ctx.fillStyle = "rgba(255, 105, 158, 0.55)";
  ctx.fillRect(-34, -10, 68, 20);
  ctx.restore();

  // Date & Title
  const textTop = photoY + drawH + 58;
  ctx.textAlign = "center";
  ctx.fillStyle = "#D6336C";
  ctx.font = "600 18px sans-serif";
  ctx.fillText(memory.date.toUpperCase(), w / 2, textTop);

  ctx.fillStyle = "#261327";
  ctx.font = "italic 34px Georgia, serif";
  ctx.fillText(memory.title, w / 2, textTop + 46);

  // Description lines
  ctx.fillStyle = "rgba(38, 19, 39, 0.82)";
  ctx.font = "22px Georgia, serif";
  const descLines = wrapLines(ctx, memory.description, w - 130).slice(0, 4);
  descLines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, textTop + 94 + idx * 30);
  });

  // Custom quote
  if (memory.quote) {
    ctx.fillStyle = "#D6336C";
    ctx.font = "italic 21px Georgia, serif";
    const quoteLines = wrapLines(ctx, `“${memory.quote}”`, w - 140).slice(0, 2);
    const quoteBase = textTop + 94 + descLines.length * 30 + 26;
    quoteLines.forEach((line, idx) => {
      ctx.fillText(line, w / 2, quoteBase + idx * 28);
    });
  }

  // Small heart doodle & page number
  ctx.fillStyle = "rgba(214, 51, 108, 0.55)";
  ctx.font = "20px Georgia, serif";
  ctx.fillText(`♡  Page ${String(pageNumber).padStart(2, "0")}  ♡`, w / 2, h - 42);
}

/**
 * Generates an intro left-side dedication page texture for when page 0 is open.
 */
function createDedicationTexture(quotes: QuotesContent): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#FFF8FB";
    ctx.fillRect(0, 0, 768, 1024);
    ctx.strokeStyle = "rgba(232, 197, 160, 0.7)";
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 672, 928);

    ctx.textAlign = "center";
    ctx.fillStyle = "#D6336C";
    ctx.font = "italic 46px Georgia, serif";
    ctx.fillText(quotes.bookCoverTitle, 384, 420);

    ctx.fillStyle = "rgba(38, 19, 39, 0.75)";
    ctx.font = "italic 24px Georgia, serif";
    ctx.fillText("Every page holds a piece of my heart.", 384, 485);

    ctx.fillStyle = "#E8C5A0";
    ctx.font = "600 22px sans-serif";
    ctx.fillText(quotes.bookCoverYears, 384, 540);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface LoveBook3DProps {
  memories: MemoryPhoto[];
  quotes: QuotesContent;
  isOpen: boolean;
  currentPage: number; // 0 .. memories.length - 1
  dragPreview: number; // -1..1 corner drag hint
  pointer: PointerOffset;
  tier: PerformanceTier;
  reducedMotion: boolean;
  onToggleOpen: () => void;
}

export function LoveBook3D({
  memories,
  quotes,
  isOpen,
  currentPage,
  dragPreview,
  pointer,
  tier,
  reducedMotion,
  onToggleOpen,
}: LoveBook3DProps) {
  const { viewport } = useThree();
  const bookGroupRef = useRef<THREE.Group>(null);
  const coverPivotRef = useRef<THREE.Group>(null);
  const turningLeafRef = useRef<THREE.Mesh>(null);

  const coverOpenAmtRef = useRef(0);
  const turnAmtRef = useRef(0);
  const lastPageRef = useRef(currentPage);
  const [turningDir, setTurningDir] = useState<1 | -1>(1);
  const [isTurning, setIsTurning] = useState(false);

  const coverTexture = useMemo(
    () => createLeatherCoverTexture(quotes.bookCoverTitle, quotes.bookCoverYears),
    [quotes.bookCoverTitle, quotes.bookCoverYears]
  );

  const dedicationTexture = useMemo(
    () => createDedicationTexture(quotes),
    [quotes]
  );

  const heartGeo = useMemo(
    () => createHeartGeometry({ curveSegments: 22, bevelSegments: 6, scale: 0.24 }),
    []
  );

  // Build & asynchronously populate CanvasTextures for each memory page
  const pageTextures = useMemo(() => {
    return memories.map((memory, idx) => {
      const canvas = document.createElement("canvas");
      canvas.width = 768;
      canvas.height = 1024;
      drawScrapbookPageCanvas(canvas, memory, idx + 1, null);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = tier === "high" ? 8 : 4;
      return { canvas, tex, memory, idx };
    });
  }, [memories, tier]);

  // Load each memory image into its page CanvasTexture cleanly
  useEffect(() => {
    let cancelled = false;
    pageTextures.forEach(({ canvas, tex, memory, idx }) => {
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        drawScrapbookPageCanvas(canvas, memory, idx + 1, img);
        tex.needsUpdate = true;
      };
      img.src = memory.src;
    });
    return () => {
      cancelled = true;
    };
  }, [pageTextures]);

  // Dispose Three.js textures & geometries on unmount
  useEffect(() => {
    return () => {
      coverTexture.dispose();
      dedicationTexture.dispose();
      heartGeo.dispose();
      pageTextures.forEach(({ tex }) => tex.dispose());
    };
  }, [coverTexture, dedicationTexture, heartGeo, pageTextures]);

  // Trigger page turn curve animation when `currentPage` changes
  useEffect(() => {
    if (lastPageRef.current === currentPage) return;
    const dir = currentPage > lastPageRef.current ? 1 : -1;
    lastPageRef.current = currentPage;
    const rafId = requestAnimationFrame(() => {
      setTurningDir(dir);
      setIsTurning(true);
      turnAmtRef.current = 0;
    });
    return () => cancelAnimationFrame(rafId);
  }, [currentPage]);

  // Store rest vertex positions & dedicated turning leaf geometry (translated once)
  const { turningLeafGeo, baseLeafPositions } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1.75, 2.34, 20, 4);
    geo.translate(0.875, 0, 0);
    const arr = new Float32Array(geo.attributes.position.array);
    return { turningLeafGeo: geo, baseLeafPositions: arr };
  }, []);

  useEffect(() => {
    return () => {
      turningLeafGeo.dispose();
    };
  }, [turningLeafGeo]);

  const pageW = 1.75;
  const pageH = 2.34;
  const bookScale = Math.min(1.06, Math.max(0.56, viewport.width / 4.4));

  useFrame((state, delta) => {
    const cam = state.camera;
    const dt = Math.min(delta, 0.05);

    // Smooth camera framing
    const targetZ = isOpen ? (viewport.width < 5 ? 5.8 : 4.55) : 4.85;
    const targetX = isOpen ? 0 : 0.45;
    cam.position.x = THREE.MathUtils.lerp(
      cam.position.x,
      targetX + (reducedMotion ? 0 : pointer.x * 0.25),
      0.06
    );
    cam.position.y = THREE.MathUtils.lerp(
      cam.position.y,
      0.32 + (reducedMotion ? 0 : -pointer.y * 0.18),
      0.06
    );
    cam.position.z = THREE.MathUtils.lerp(cam.position.z, targetZ, 0.07);
    cam.lookAt(0, 0.05, 0);

    if (bookGroupRef.current) {
      bookGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        bookGroupRef.current.rotation.x,
        isOpen ? -0.22 : -0.14,
        0.06
      );
      bookGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        bookGroupRef.current.rotation.y,
        (isOpen ? 0 : -0.28) + (reducedMotion ? 0 : pointer.x * 0.14),
        0.06
      );
    }

    // Hinge cover open smoothly (-168 deg)
    const targetOpen = isOpen ? 1 : 0;
    coverOpenAmtRef.current = THREE.MathUtils.lerp(
      coverOpenAmtRef.current,
      targetOpen,
      reducedMotion ? 0.4 : 0.09
    );
    if (coverPivotRef.current) {
      coverPivotRef.current.rotation.y = -coverOpenAmtRef.current * Math.PI * 0.94;
    }

    // Turning leaf curvature & rotation
    if (isTurning) {
      turnAmtRef.current = Math.min(
        1,
        turnAmtRef.current + dt * (reducedMotion ? 4.5 : 1.95)
      );
      if (turnAmtRef.current >= 1) {
        setIsTurning(false);
      }
    }

    if (turningLeafRef.current) {
      const t = isTurning
        ? turnAmtRef.current
        : Math.min(0.45, Math.abs(dragPreview) * 0.45);
      const effectiveAngle =
        turningDir === 1 ? -t * Math.PI * 0.92 : -(1 - t) * Math.PI * 0.92;

      turningLeafRef.current.rotation.y =
        isTurning || Math.abs(dragPreview) > 0.02
          ? dragPreview > 0 && !isTurning
            ? -Math.PI * 0.92 + t * Math.PI * 0.92
            : effectiveAngle
          : 0;

      // Apply organic paper arch curve across vertices
      const posAttr = turningLeafGeo.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const bendStrength = Math.sin(t * Math.PI) * 0.36;

      for (let i = 0; i < posAttr.count; i++) {
        const bx = baseLeafPositions[i * 3];
        const by = baseLeafPositions[i * 3 + 1];
        const u = bx / pageW; // 0 at spine -> 1 at outer edge
        arr[i * 3] = bx;
        arr[i * 3 + 1] = by;
        arr[i * 3 + 2] = Math.sin(u * Math.PI) * bendStrength;
      }
      posAttr.needsUpdate = true;
      turningLeafGeo.computeVertexNormals();
    }
  });

  const leftTex =
    currentPage > 0
      ? pageTextures[currentPage - 1]?.tex ?? dedicationTexture
      : dedicationTexture;
  const rightTex = pageTextures[currentPage]?.tex ?? dedicationTexture;

  return (
    <group ref={bookGroupRef} scale={bookScale} position={[0, 0.1, 0]}>
      {/* Soft shadow beneath the book */}
      <mesh position={[0, -0.14, -0.08]} rotation={[0, 0, 0]}>
        <planeGeometry args={[isOpen ? 4.2 : 2.3, 2.8]} />
        <meshBasicMaterial color="#261327" transparent opacity={0.18} depthWrite={false} />
      </mesh>

      {/* Back Cover (stays grounded on right side when open) */}
      <mesh position={[pageW * 0.5 + 0.04, 0, -0.09]}>
        <boxGeometry args={[pageW + 0.14, pageH + 0.14, 0.06]} />
        <meshStandardMaterial color="#F7A9C9" roughness={0.62} metalness={0.08} />
      </mesh>

      {/* Spine */}
      <mesh position={[-0.02, 0, -0.045]}>
        <cylinderGeometry args={[0.065, 0.065, pageH + 0.14, 16]} />
        <meshStandardMaterial color="#F49AC0" roughness={0.58} metalness={0.1} />
      </mesh>

      {/* Satin Deep-Rose Ribbon Bookmark */}
      <mesh position={[0.02, -pageH * 0.12, 0.028]} rotation={[0, 0, 0.04]}>
        <boxGeometry args={[0.07, pageH + 0.48, 0.008]} />
        <meshPhysicalMaterial
          color="#D6336C"
          roughness={0.25}
          clearcoat={0.75}
          sheen={0.9}
          sheenColor="#FFB7D5"
        />
      </mesh>

      {/* Left Spread Page (visible when book is open) */}
      {isOpen && (
        <mesh position={[-pageW * 0.5 - 0.02, 0, -0.03]}>
          <planeGeometry args={[pageW, pageH]} />
          <meshStandardMaterial map={leftTex} roughness={0.85} />
        </mesh>
      )}

      {/* Right Paper Block & Active Right Page */}
      <mesh position={[pageW * 0.5 + 0.02, 0, -0.04]}>
        <boxGeometry args={[pageW, pageH, 0.055]} />
        <meshStandardMaterial color="#FFF6FA" roughness={0.9} />
      </mesh>
      <mesh position={[pageW * 0.5 + 0.02, 0, -0.008]}>
        <planeGeometry args={[pageW, pageH]} />
        <meshStandardMaterial map={rightTex} roughness={0.85} />
      </mesh>

      {/* Curved Turning Page Leaf */}
      <mesh
        ref={turningLeafRef}
        geometry={turningLeafGeo}
        position={[0.02, 0, 0.005]}
        visible={isOpen && (isTurning || Math.abs(dragPreview) > 0.02)}
      >
        <meshStandardMaterial
          map={rightTex}
          side={THREE.DoubleSide}
          roughness={0.82}
        />
      </mesh>

      {/* Hinged Luxury Leather Front Cover with Embossed Gold & 3D Heart */}
      <group
        ref={coverPivotRef}
        position={[-0.02, 0, 0.035]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 8) return;
          onToggleOpen();
        }}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <mesh position={[pageW * 0.5 + 0.04, 0, 0]}>
          <boxGeometry args={[pageW + 0.14, pageH + 0.14, 0.05]} />
          <meshStandardMaterial
            map={coverTexture}
            roughness={0.55}
            metalness={0.12}
          />
        </mesh>

        {/* Raised Golden Heart Ornament on Front Cover */}
        <mesh
          geometry={heartGeo}
          position={[pageW * 0.5 + 0.04, -0.22, 0.05]}
        >
          <meshStandardMaterial
            color="#E8C5A0"
            emissive="#E8C5A0"
            emissiveIntensity={0.22}
            metalness={0.78}
            roughness={0.22}
          />
        </mesh>
      </group>
    </group>
  );
}

export interface LoveBookOverlayProps {
  memories: MemoryPhoto[];
  quotes: QuotesContent;
  isOpen: boolean;
  currentPage: number;
  webglSupported: boolean;
  hasPageTurnSfx: boolean;
  pageTurnSfxSrc: string;
  isMuted: boolean;
  onOpenBook: () => void;
  onPageChange: (nextPage: number) => void;
  onDragPreviewChange: (val: number) => void;
  onContinueToLetter: () => void;
}

export function LoveBookOverlay({
  memories,
  quotes,
  isOpen,
  currentPage,
  webglSupported,
  hasPageTurnSfx,
  pageTurnSfxSrc,
  isMuted,
  onOpenBook,
  onPageChange,
  onDragPreviewChange,
  onContinueToLetter,
}: LoveBookOverlayProps) {
  const sfxRef = useRef<HTMLAudioElement | null>(null);
  const dragStartRef = useRef<number | null>(null);
  const [failedFallbackImg, setFailedFallbackImg] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    if (!hasPageTurnSfx || typeof Audio === "undefined") return;
    const audio = new Audio(pageTurnSfxSrc);
    audio.volume = 0.35;
    audio.preload = "none";
    sfxRef.current = audio;
    return () => {
      sfxRef.current = null;
    };
  }, [hasPageTurnSfx, pageTurnSfxSrc]);

  const playFlipSfx = useCallback(() => {
    if (!hasPageTurnSfx || isMuted || !sfxRef.current) return;
    sfxRef.current.currentTime = 0;
    sfxRef.current.play().catch(() => {});
  }, [hasPageTurnSfx, isMuted]);

  const totalPages = memories.length;
  const activeMemory = memories[currentPage] ?? memories[0];

  const turnNext = useCallback(() => {
    if (!isOpen) {
      onOpenBook();
      playFlipSfx();
      return;
    }
    if (currentPage < totalPages - 1) {
      onPageChange(currentPage + 1);
      playFlipSfx();
    }
  }, [currentPage, isOpen, onOpenBook, onPageChange, playFlipSfx, totalPages]);

  const turnPrev = useCallback(() => {
    if (isOpen && currentPage > 0) {
      onPageChange(currentPage - 1);
      playFlipSfx();
    }
  }, [currentPage, isOpen, onPageChange, playFlipSfx]);

  const isOpenRef = useRef(isOpen);
  const turnNextRef = useRef(turnNext);
  const turnPrevRef = useRef(turnPrev);
  const onDragPreviewRef = useRef(onDragPreviewChange);

  useEffect(() => {
    isOpenRef.current = isOpen;
    turnNextRef.current = turnNext;
    turnPrevRef.current = turnPrev;
    onDragPreviewRef.current = onDragPreviewChange;
  }, [isOpen, onDragPreviewChange, turnNext, turnPrev]);

  // Mobile swipe & desktop corner drag handlers (bound once, capture-safe)
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!isOpenRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, input, a")) return;
      dragStartRef.current = e.clientX;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isOpenRef.current || dragStartRef.current === null) return;
      const dx = e.clientX - dragStartRef.current;
      const norm = Math.max(-1, Math.min(1, dx / 180));
      onDragPreviewRef.current(norm);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isOpenRef.current || dragStartRef.current === null) return;
      const dx = e.clientX - dragStartRef.current;
      dragStartRef.current = null;
      onDragPreviewRef.current(0);

      if (dx < -45) turnNextRef.current();
      else if (dx > 45) turnPrevRef.current();
    };

    window.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
    window.addEventListener("pointermove", onPointerMove, { capture: true, passive: true });
    window.addEventListener("pointerup", onPointerUp, { capture: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("pointermove", onPointerMove, { capture: true });
      window.removeEventListener("pointerup", onPointerUp, { capture: true });
    };
  }, []);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7 }}
      className="pointer-events-none relative z-20 min-h-dvh w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-16 pb-6 safe-inset-padding select-none"
      aria-label="The Book of Us"
    >
      {/* Header */}
      <header className="text-center max-w-lg pointer-events-none">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#D6336C]/80 font-semibold">
          Chapter III • Scrapbook
        </span>
        <h2 className="mt-1 font-serif text-2xl sm:text-4xl font-medium text-[#261327]">
          {quotes.bookChapterTitle}
        </h2>
        <p className="mt-1 font-sans text-xs sm:text-sm text-[#261327]/65">
          {isOpen
            ? "Swipe or drag corners to turn pages"
            : "Tap the golden heart cover to open"}
        </p>
      </header>

      {/* Responsive 2D Book Fallback for non-WebGL / weak devices */}
      {!webglSupported && (
        <div className="pointer-events-auto my-4 w-full max-w-md">
          {!isOpen ? (
            <button
              type="button"
              onClick={turnNext}
              className="w-full rounded-r-3xl rounded-l-lg bg-gradient-to-br from-[#FFD4E5] via-[#FFB7D5] to-[#F39DC1] p-10 text-center border-2 border-[#E8C5A0] shadow-2xl cursor-pointer hover:scale-[1.01] transition-transform"
            >
              <p className="font-serif italic text-3xl text-[#261327]">
                {quotes.bookCoverTitle}
              </p>
              <p className="mt-2 font-sans text-sm tracking-[0.25em] text-[#D6336C] font-semibold">
                {quotes.bookCoverYears}
              </p>
              <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#FFF8FB]/75 px-4 py-1.5 text-xs font-semibold text-[#D6336C]">
                <BookOpen className="w-3.5 h-3.5" /> Open Book
              </span>
            </button>
          ) : (
            activeMemory && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMemory.id}
                  initial={{ opacity: 0, rotateY: -12 }}
                  animate={{ opacity: 1, rotateY: 0 }}
                  exit={{ opacity: 0, rotateY: 12 }}
                  transition={{ duration: 0.45 }}
                  className="rounded-2xl bg-[#FFF8FB] p-5 border border-[#E8C5A0]/70 shadow-2xl text-center"
                >
                  <div className="flex justify-end text-[#D6336C]/45 mb-1">
                    <Flower2 className="w-5 h-5" />
                  </div>
                  <div className="relative mx-auto max-w-[260px] bg-white p-2 rounded shadow-md">
                    {!failedFallbackImg[activeMemory.id] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={activeMemory.src}
                        alt={activeMemory.title}
                        onError={() =>
                          setFailedFallbackImg((p) => ({
                            ...p,
                            [activeMemory.id]: true,
                          }))
                        }
                        className="w-full max-h-52 object-contain"
                      />
                    ) : (
                      <div className="py-14 font-serif italic text-[#D6336C]">
                        {activeMemory.title}
                      </div>
                    )}
                  </div>
                  <p className="mt-3 font-sans text-[11px] uppercase tracking-[0.2em] text-[#D6336C]">
                    {activeMemory.date}
                  </p>
                  <h3 className="mt-1 font-serif italic text-xl text-[#261327]">
                    {activeMemory.title}
                  </h3>
                  <p className="mt-2 font-sans text-xs text-[#261327]/75 leading-relaxed">
                    {activeMemory.description}
                  </p>
                  {activeMemory.quote && (
                    <p className="mt-2 font-serif italic text-xs text-[#D6336C]">
                      “{activeMemory.quote}”
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            )
          )}
        </div>
      )}

      {/* Bottom Controls */}
      <div className="pointer-events-auto w-full max-w-xl flex flex-col items-center gap-3.5 mt-auto">
        {!isOpen ? (
          <MagneticButton
            type="button"
            onClick={turnNext}
            className="liquid-glass-light inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm sm:text-base font-sans font-semibold text-[#D6336C] shadow-xl hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Open {quotes.bookCoverTitle} ♡</span>
          </MagneticButton>
        ) : (
          <>
            {/* Compact reading card for effortless legibility on phones */}
            {webglSupported && activeMemory && (
              <div className="liquid-glass-light rounded-2xl px-4 py-2.5 max-w-md w-full text-center">
                <p className="font-serif italic text-sm text-[#261327]">
                  {activeMemory.title} —{" "}
                  <span className="text-[#D6336C]">{activeMemory.date}</span>
                </p>
                {activeMemory.quote && (
                  <p className="mt-0.5 font-sans text-[11px] text-[#261327]/70 flex items-center justify-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#E8C5A0] shrink-0" />
                    <span>“{activeMemory.quote}”</span>
                  </p>
                )}
              </div>
            )}

            <div className="liquid-glass-light rounded-full px-4 py-2 inline-flex items-center gap-4">
              <button
                type="button"
                onClick={turnPrev}
                disabled={currentPage === 0}
                aria-label="Previous page"
                className="p-1.5 rounded-full bg-white/60 text-[#D6336C] disabled:opacity-35 hover:bg-white cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="font-sans text-xs font-semibold text-[#261327] tabular-nums">
                Page {currentPage + 1} of {totalPages}
              </span>

              <button
                type="button"
                onClick={turnNext}
                disabled={currentPage >= totalPages - 1}
                aria-label="Next page"
                className="p-1.5 rounded-full bg-white/60 text-[#D6336C] disabled:opacity-35 hover:bg-white cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

        <MagneticButton
          type="button"
          onClick={onContinueToLetter}
          className="liquid-glass-light inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs sm:text-sm font-sans font-semibold text-[#D6336C] hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
        >
          <Mail className="w-4 h-4" />
          <span>Things My Heart Wants To Say ♡</span>
        </MagneticButton>
      </div>
    </motion.section>
  );
}

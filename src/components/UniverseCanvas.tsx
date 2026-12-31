"use client";

import React, { Component, Suspense, lazy, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { GlassHeart } from "@/components/GlassHeart";
import { ParticleSystem } from "@/components/ParticleSystem";
import { BackgroundEffects3D } from "@/components/BackgroundEffects";
import { PortalTransition3D } from "@/components/PortalTransition";
import { NewYearTransition3D } from "@/components/NewYearTransition";
import { StoryTransition3D } from "@/components/StoryTransition";
import { MemoryGallery3D } from "@/components/MemoryGallery";
import { LoveLetter3D, type EnvelopeState } from "@/components/LoveLetter";
import { Phase2Ending3D } from "@/components/Phase2Ending";
import { QuizEntrance3D } from "@/components/phase3/QuizEntrance";
import type { GrandFinaleStep } from "@/components/phase5/GrandFinale3D";
import type {
  DeviceCapabilities,
  ExperienceStage,
  NewYearPhase,
  PointerOffset,
} from "@/types/universe";
import type { UniverseContentBundle } from "@/types/content";

// Lazy-load heavy Phase 3 & Phase 5 3D environments so initial bundle stays lean
const LazyGiftBox3D = lazy(() =>
  import("@/components/phase3/GiftBox3D").then((m) => ({
    default: m.GiftBox3D,
  }))
);

const LazyGrandFinale3D = lazy(() =>
  import("@/components/phase5/GrandFinale3D").then((m) => ({
    default: m.GrandFinale3D,
  }))
);

interface WebGLErrorBoundaryProps {
  onError: () => void;
  children: React.ReactNode;
}

class WebGLErrorBoundary extends Component<
  WebGLErrorBoundaryProps,
  { hasError: boolean }
> {
  constructor(props: WebGLErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const CAMERA_OWNED_STAGES: ReadonlySet<ExperienceStage> = new Set([
  "portal",
  "newyear",
  "story-transition",
  "memories-gallery",
  "love-letter",
  "phase2-ending",
  "quiz-entrance",
  "gift-box",
  "our-forever",
]);

/**
 * Adaptive frame-rate safeguard with hysteresis: steps quality down once if sustained
 * frame times exceed ~36ms (~27fps) without oscillating back and forth.
 */
function AdaptivePerfMonitor({
  tier,
  enabled,
  onDowngrade,
}: {
  tier: DeviceCapabilities["tier"];
  enabled: boolean;
  onDowngrade: () => void;
}) {
  const sampleRef = useRef({ count: 0, totalMs: 0, downgraded: false });

  useFrame((_, delta) => {
    if (!enabled || tier === "minimal" || sampleRef.current.downgraded) return;
    const ms = Math.min(delta * 1000, 120);
    sampleRef.current.count += 1;
    sampleRef.current.totalMs += ms;

    if (sampleRef.current.count >= 75) {
      const avg = sampleRef.current.totalMs / sampleRef.current.count;
      sampleRef.current.count = 0;
      sampleRef.current.totalMs = 0;
      if (avg > 38) {
        sampleRef.current.downgraded = true;
        onDowngrade();
      }
    }
  });

  return null;
}

function CameraRig({
  stage,
  pointer,
  reducedMotion,
}: {
  stage: ExperienceStage;
  pointer: PointerOffset;
  reducedMotion: boolean;
}) {
  useFrame((state) => {
    if (CAMERA_OWNED_STAGES.has(stage)) {
      return;
    }
    const cam = state.camera;

    const targetX = reducedMotion ? 0 : pointer.x * 0.25;
    const targetY =
      stage === "hero"
        ? 0.15 + (reducedMotion ? 0 : pointer.y * 0.18)
        : pointer.y * 0.14;
    const targetZ = stage === "hero" ? 5.1 : 5.2;

    cam.position.x = THREE.MathUtils.lerp(cam.position.x, targetX, 0.06);
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, targetY, 0.06);
    cam.position.z = THREE.MathUtils.lerp(cam.position.z, targetZ, 0.08);
    cam.lookAt(0, 0, 0);

    if (cam instanceof THREE.PerspectiveCamera) {
      cam.fov = THREE.MathUtils.lerp(cam.fov, 46, 0.08);
      cam.updateProjectionMatrix();
    }
  });

  return null;
}

export interface UniverseCanvasProps {
  stage: ExperienceStage;
  isPageVisible: boolean;
  content: UniverseContentBundle;
  holdProgress: number;
  portalProgress: number;
  newYearPhase: NewYearPhase;
  morphProgress: number;
  approachProgress: number;
  storyTransitionProgress: number;
  galleryActiveIndex: number;
  selectedMemoryId: string | null;
  envelopeState: EnvelopeState;
  envelopeOpenProgress: number;
  giftOpen: boolean;
  giftOpenProgress: number;
  giftBiggestSurprise: boolean;
  finaleStep: GrandFinaleStep;
  finaleHoldProgress: number;
  midnightUnlocked: boolean;
  pointer: PointerOffset;
  capabilities: DeviceCapabilities;
  onSelectMemory: (memoryId: string) => void;
  onTapSeal: () => void;
  onPullGiftRibbon: () => void;
  onCanvasReady: () => void;
  onWebGLError: () => void;
  onWebGLRestore?: () => void;
  onPerformanceDowngrade?: () => void;
  autoAdaptQuality?: boolean;
}

export function UniverseCanvas({
  stage,
  isPageVisible,
  content,
  holdProgress,
  portalProgress,
  newYearPhase,
  morphProgress,
  approachProgress,
  storyTransitionProgress,
  galleryActiveIndex,
  selectedMemoryId,
  envelopeState,
  envelopeOpenProgress,
  giftOpen,
  giftOpenProgress,
  giftBiggestSurprise,
  finaleStep,
  finaleHoldProgress,
  midnightUnlocked,
  pointer,
  capabilities,
  onSelectMemory,
  onTapSeal,
  onPullGiftRibbon,
  onCanvasReady,
  onWebGLError,
  onWebGLRestore,
  onPerformanceDowngrade,
  autoAdaptQuality = true,
}: UniverseCanvasProps) {
  const isBrightWorld =
    (stage === "newyear" && newYearPhase === "celebrating-2027") ||
    stage === "hero" ||
    stage === "story-transition" ||
    stage === "memories-gallery" ||
    stage === "love-letter" ||
    stage === "phase2-ending" ||
    stage === "quiz-entrance" ||
    stage === "love-quiz" ||
    stage === "gift-box" ||
    stage === "bucket-list";

  const fantasyMix = isBrightWorld ? 1 : 0;

  const heartVisible =
    stage === "loading" ||
    stage === "unlock" ||
    (stage === "portal" && portalProgress < 0.26) ||
    stage === "hero" ||
    (stage === "story-transition" && storyTransitionProgress < 0.34) ||
    (stage === "our-forever" && finaleStep === "final-ending");

  const heartBurstScale =
    stage === "portal"
      ? 1 + portalProgress * 1.4
      : stage === "story-transition"
      ? 1 + storyTransitionProgress * 1.2
      : 1;

  const heartVisibility =
    stage === "portal"
      ? Math.max(0, 1 - portalProgress / 0.26)
      : stage === "story-transition"
      ? Math.max(0, 1 - storyTransitionProgress / 0.34)
      : 1;

  const heartPosition: [number, number, number] = useMemo(() => {
    if (stage === "hero" || stage === "story-transition") {
      return [0, capabilities.isMobileViewport ? 0.55 : 0.72, 0];
    }
    return [0, capabilities.isMobileViewport ? 0.15 : 0, 0];
  }, [capabilities.isMobileViewport, stage]);

  const heartScale = useMemo(() => {
    if (stage === "hero" || stage === "story-transition") {
      return capabilities.isMobileViewport ? 0.72 : 0.96;
    }
    return capabilities.isMobileViewport ? 0.7 : 0.9;
  }, [capabilities.isMobileViewport, stage]);

  const particleMode =
    stage === "loading" || stage === "unlock"
      ? "orbit"
      : stage === "portal" ||
        (stage === "story-transition" && storyTransitionProgress < 0.48)
      ? "burst"
      : "universe";

  const activeBurstProgress =
    stage === "portal"
      ? portalProgress
      : stage === "story-transition"
      ? Math.min(1, storyTransitionProgress / 0.48)
      : 0;

  const allowCanvasClicks =
    stage === "memories-gallery" ||
    stage === "love-letter" ||
    stage === "gift-box";

  if (!capabilities.webglSupported) return null;

  return (
    <WebGLErrorBoundary onError={onWebGLError}>
      <div
        className={`fixed inset-0 z-0 ${
          allowCanvasClicks ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden="true"
      >
        <Canvas
          frameloop={isPageVisible ? "always" : "never"}
          style={{ width: "100%", height: "100%", display: "block" }}
          dpr={capabilities.dpr}
          camera={{ position: [0, 0, 5.2], fov: 46, near: 0.1, far: 80 }}
          gl={{
            antialias: capabilities.tier !== "minimal",
            alpha: false,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            const canvasEl = gl.domElement;
            canvasEl.addEventListener(
              "webglcontextlost",
              (event) => {
                event.preventDefault();
                onWebGLError();
              },
              false
            );
            canvasEl.addEventListener(
              "webglcontextrestored",
              () => {
                onWebGLRestore?.();
              },
              false
            );
            onCanvasReady();
          }}
        >
          <color
            attach="background"
            args={[isBrightWorld ? "#FFE4EF" : "#261327"]}
          />

          <AdaptivePerfMonitor
            tier={capabilities.tier}
            enabled={autoAdaptQuality}
            onDowngrade={() => onPerformanceDowngrade?.()}
          />

          <CameraRig
            stage={stage}
            pointer={pointer}
            reducedMotion={capabilities.prefersReducedMotion}
          />

          {/* Procedural local HDR reflections (zero external network fetches) */}
          <Environment resolution={64} frames={1}>
            <Lightformer
              form="ring"
              intensity={2.2}
              color="#FFF8FB"
              scale={6}
              position={[0, 4, 4]}
            />
            <Lightformer
              form="rect"
              intensity={1.8}
              color="#FFB7D5"
              scale={[8, 4, 1]}
              position={[-5, 1, 2]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.6}
              color="#E8C5A0"
              scale={[7, 4, 1]}
              position={[5, -1, 3]}
              target={[0, 0, 0]}
            />
          </Environment>

          <ambientLight intensity={isBrightWorld ? 1.1 : 0.65} color="#FFE4EF" />
          <pointLight
            position={[3.5, 4, 4]}
            intensity={isBrightWorld ? 2.4 : 2.8}
            color="#FFF8FB"
          />
          <pointLight
            position={[-4, -2, 3]}
            intensity={1.8}
            color="#FF699E"
          />
          <pointLight
            position={[0, 2.5, -3]}
            intensity={1.5}
            color="#E8C5A0"
          />

          {/* Aurora backdrop */}
          <BackgroundEffects3D
            fantasyMix={fantasyMix}
            reducedMotion={capabilities.prefersReducedMotion}
          />

          {/* Unified particle system */}
          <ParticleSystem
            mode={particleMode}
            count={capabilities.particleCount}
            holdProgress={holdProgress}
            burstProgress={activeBurstProgress}
            pointer={pointer}
            tier={capabilities.tier}
            reducedMotion={capabilities.prefersReducedMotion}
            heroWarmth={stage === "hero" ? 1 : 0}
          />

          {/* Floating Liquid-Glass 3D Heart */}
          {heartVisible && (
            <GlassHeart
              holdProgress={stage === "unlock" ? holdProgress : 0}
              scale={heartScale}
              position={heartPosition}
              pointer={pointer}
              tier={capabilities.tier}
              reducedMotion={capabilities.prefersReducedMotion}
              isMobile={capabilities.isMobileViewport}
              showRipples={stage === "loading" || stage === "unlock" || stage === "hero"}
              burstScale={heartBurstScale}
              visibility={heartVisibility}
            />
          )}

          {/* Dimensional Portal Travel */}
          {stage === "portal" && (
            <PortalTransition3D
              progress={portalProgress}
              tier={capabilities.tier}
              reducedMotion={capabilities.prefersReducedMotion}
            />
          )}

          {/* Goodbye 2026 -> Hello 2027 */}
          {stage === "newyear" && (
            <NewYearTransition3D
              phase={newYearPhase}
              morphProgress={morphProgress}
              approachProgress={approachProgress}
              pointer={pointer}
              tier={capabilities.tier}
              reducedMotion={capabilities.prefersReducedMotion}
            />
          )}

          {/* Phase 2: Cinematic Chapter Transition */}
          {stage === "story-transition" && (
            <StoryTransition3D
              progress={storyTransitionProgress}
              memories={content.memories}
              tier={capabilities.tier}
              reducedMotion={capabilities.prefersReducedMotion}
            />
          )}

          {/* Phase 2: Interactive 3D Photo Gallery */}
          {stage === "memories-gallery" && (
            <MemoryGallery3D
              memories={content.memories}
              activeIndex={galleryActiveIndex}
              selectedId={selectedMemoryId}
              pointer={pointer}
              tier={capabilities.tier}
              reducedMotion={capabilities.prefersReducedMotion}
              onSelect={(mem) => onSelectMemory(mem.id)}
            />
          )}

          {/* Phase 2: Interactive 3D Love Letter */}
          {stage === "love-letter" && (
            <LoveLetter3D
              envelopeState={envelopeState}
              openProgress={envelopeOpenProgress}
              pointer={pointer}
              tier={capabilities.tier}
              reducedMotion={capabilities.prefersReducedMotion}
              onTapSeal={onTapSeal}
            />
          )}

          {/* Phase 2 Ending: Question Marks & Hearts */}
          {stage === "phase2-ending" && (
            <Phase2Ending3D
              pointer={pointer}
              tier={capabilities.tier}
              reducedMotion={capabilities.prefersReducedMotion}
            />
          )}

          {/* Phase 3: Cinematic Quiz Entrance */}
          {stage === "quiz-entrance" && (
            <QuizEntrance3D
              pointer={pointer}
              tier={capabilities.tier}
              reducedMotion={capabilities.prefersReducedMotion}
            />
          )}

          {/* Phase 3: Lazy-Loaded 3D Virtual Gift Box */}
          {stage === "gift-box" && (
            <Suspense fallback={null}>
              <LazyGiftBox3D
                isOpen={giftOpen}
                openProgress={giftOpenProgress}
                biggestSurpriseActive={giftBiggestSurprise}
                pointer={pointer}
                tier={capabilities.tier}
                reducedMotion={capabilities.prefersReducedMotion}
                onPullRibbon={onPullGiftRibbon}
              />
            </Suspense>
          )}

          {/* Phase 5: Lazy-Loaded 3D Grand Finale */}
          {stage === "our-forever" && (
            <Suspense fallback={null}>
              <LazyGrandFinale3D
                step={finaleStep}
                holdProgress={finaleHoldProgress}
                pointer={pointer}
                tier={capabilities.tier}
                reducedMotion={capabilities.prefersReducedMotion}
                midnightUnlocked={midnightUnlocked}
              />
            </Suspense>
          )}
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}

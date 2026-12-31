"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import {
  DEFAULT_FINALE_FINAL_MESSAGE,
  UNIVERSE_CONFIG,
} from "@/config/universe.config";
import {
  getDefaultDeviceCapabilities,
  getDeviceCapabilities,
} from "@/lib/device";
import { computeCountdown } from "@/components/Countdown";
import { UniverseCanvas } from "@/components/UniverseCanvas";
import { BackgroundEffects } from "@/components/BackgroundEffects";
import { LoadingScreen } from "@/components/LoadingScreen";
import { HeartUnlock } from "@/components/HeartUnlock";
import { PortalTransitionOverlay } from "@/components/PortalTransition";
import { NewYearTransitionOverlay } from "@/components/NewYearTransition";
import { RomanticHero } from "@/components/RomanticHero";
import { useMusicPlayer } from "@/components/MusicController";
import { MobileControlHeader } from "@/components/MobileControlHeader";
import { RomanticMicroInteractions } from "@/components/RomanticMicroInteractions";
import { StoryTransitionOverlay } from "@/components/StoryTransition";
import { MemoryGalleryOverlay } from "@/components/MemoryGallery";
import { LoveLetterOverlay, type EnvelopeState } from "@/components/LoveLetter";
import { Phase2EndingOverlay } from "@/components/Phase2Ending";
import { QuizEntranceOverlay } from "@/components/phase3/QuizEntrance";
import { LoveQuiz } from "@/components/phase3/LoveQuiz";
import { GiftBoxOverlay } from "@/components/phase3/GiftBox";
import { BucketListChapter } from "@/components/phase3/BucketList";
import { Phase3EndingOverlay } from "@/components/phase3/Phase3Ending";
import {
  DEFAULT_BUCKET_LIST,
  DEFAULT_GAME_PREFS,
  EMPTY_PERSONAL_REPLY,
  submissionService,
} from "@/lib/submission/submissionService";
import type { SiteCustomisation } from "@/lib/content/universeServerLoader";
import { useDeviceTilt } from "@/lib/useDeviceTilt";
import type { GrandFinaleStep } from "@/components/phase5/GrandFinale3D";
import { GrandFinaleOverlay } from "@/components/phase5/GrandFinale";
import type { UniverseContentBundle } from "@/types/content";
import type {
  Phase3ContentBundle,
  Phase3SessionSubmission,
} from "@/types/phase3";
import type {
  DeviceCapabilities,
  ExperienceStage,
  NewYearPhase,
  PerformanceTier,
  PointerOffset,
} from "@/types/universe";

export interface UniverseExperienceProps {
  content: UniverseContentBundle;
  phase3Content: Phase3ContentBundle;
  hasCustomAudioFile: boolean;
  hasCoverArt: boolean;
  hasPageTurnSfx: boolean;
  dbConfigured?: boolean;
  customisation?: SiteCustomisation;
}

export function UniverseExperience({
  content,
  phase3Content,
  hasCustomAudioFile,
  hasCoverArt,
  dbConfigured = false,
  customisation,
}: UniverseExperienceProps) {
  const [capabilities, setCapabilities] = useState<DeviceCapabilities>(() =>
    getDefaultDeviceCapabilities()
  );
  const [capabilitiesReady, setCapabilitiesReady] = useState(false);
  const [qualityMode, setQualityMode] = useState<"auto" | PerformanceTier>("auto");
  const [perfDowngradeSteps, setPerfDowngradeSteps] = useState(0);
  const [reducedMotionOverride, setReducedMotionOverride] = useState(false);
  const [tiltEnabled, setTiltEnabled] = useState(false);
  const [webglLost, setWebglLost] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(true);
  const [stage, setStage] = useState<ExperienceStage>("loading");
  const [assetsReady, setAssetsReady] = useState(false);

  // Phase 1 Unlock & portal state
  const [holdProgress, setHoldProgress] = useState(0);
  const [portalProgress, setPortalProgress] = useState(0);

  // Phase 1 New Year 2026 -> 2027 state
  const [newYearPhase, setNewYearPhase] =
    useState<NewYearPhase>("approaching-2026");
  const [approachProgress, setApproachProgress] = useState(0);
  const [morphProgress, setMorphProgress] = useState(0);
  const [isPastMidnight, setIsPastMidnight] = useState<boolean>(false);

  // Phase 2 state
  const [storyTransitionProgress, setStoryTransitionProgress] = useState(0);
  const [galleryActiveIndex, setGalleryActiveIndex] = useState(0);
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);
  const [envelopeState, setEnvelopeState] = useState<EnvelopeState>("sealed");
  const [envelopeOpenProgress, setEnvelopeOpenProgress] = useState(0);

  // Phase 3 session state
  const [sessionDraft, setSessionDraft] = useState<Phase3SessionSubmission>(
    () => ({
      sessionId: "ssr-session",
      quizAnswers: [],
      gamePreferences: { ...DEFAULT_GAME_PREFS, thisOrThatChoices: [] },
      discoveredWishIds: [],
      scratchedRewardIds: [],
      openedEnvelopeIds: [],
      personalReply: { ...EMPTY_PERSONAL_REPLY },
      bucketList: {
        ...DEFAULT_BUCKET_LIST,
        selectedIds: phase3Content.bucketListItems
          .filter((item) => item.selectedByGuest)
          .map((item) => item.id),
        customIdeas: [],
      },
      submittedAt: null,
    })
  );
  const [giftOpen, setGiftOpen] = useState(false);
  const [giftOpenProgress, setGiftOpenProgress] = useState(0);
  const [giftBiggestSurprise, setGiftBiggestSurprise] = useState(false);

  // Phase 5 Grand Finale state
  const [finaleStep, setFinaleStep] = useState<GrandFinaleStep>("seq1-universe");
  const [finaleHoldProgress, setFinaleHoldProgress] = useState(0);
  const [midnightUnlocked, setMidnightUnlocked] = useState<boolean>(
    Boolean(
      customisation?.adminPreviewMidnight ||
        (customisation?.serverNowMs &&
          computeCountdown(
            UNIVERSE_CONFIG.newYear.countdownTargetIso,
            customisation.serverNowMs
          ).isPastMidnight)
    )
  );

  const [pointer, setPointer] = useState<PointerOffset>({ x: 0, y: 0 });
  const pointerLastRef = useRef({ time: 0, x: 0, y: 0 });
  const {
    tilt,
    isSupported: tiltSupported,
    requestTiltPermission,
    resetTilt,
  } = useDeviceTilt(
    tiltEnabled &&
      capabilitiesReady &&
      !capabilities.prefersReducedMotion &&
      !reducedMotionOverride
  );
  const celebrationStartedRef = useRef(false);

  const effectiveCapabilities: DeviceCapabilities = useMemo(() => {
    const prefersReduced =
      capabilities.prefersReducedMotion || reducedMotionOverride;
    let tier: PerformanceTier = capabilities.tier;
    if (qualityMode !== "auto") {
      tier = qualityMode;
    } else if (perfDowngradeSteps > 0) {
      if (tier === "high") {
        tier = perfDowngradeSteps >= 2 ? "minimal" : "balanced";
      } else if (tier === "balanced") {
        tier = "minimal";
      }
    }
    if (prefersReduced) tier = "minimal";

    const dpr: [number, number] =
      tier === "high"
        ? [1, capabilities.isMobileViewport ? 1.5 : 1.75]
        : tier === "balanced"
        ? [1, 1.35]
        : [1, 1];

    const particleCount =
      tier === "high"
        ? capabilities.isMobileViewport
          ? 260
          : 520
        : tier === "balanced"
        ? 180
        : 72;

    const petalCount = prefersReduced
      ? 0
      : tier === "high"
      ? 10
      : tier === "balanced"
      ? 6
      : 0;

    return {
      ...capabilities,
      webglSupported: capabilities.webglSupported && !webglLost,
      prefersReducedMotion: prefersReduced,
      tier,
      dpr,
      particleCount,
      petalCount,
    };
  }, [
    capabilities,
    perfDowngradeSteps,
    qualityMode,
    reducedMotionOverride,
    webglLost,
  ]);

  const effectivePointer: PointerOffset = useMemo(
    () => ({
      x: Math.max(-1, Math.min(1, pointer.x * 0.75 + tilt.x * 0.45)),
      y: Math.max(-1, Math.min(1, pointer.y * 0.75 + tilt.y * 0.45)),
    }),
    [pointer.x, pointer.y, tilt.x, tilt.y]
  );

  const music = useMusicPlayer({
    track: content.music,
    hasCustomAudioFile,
    hasCoverArt,
    enabled: customisation?.music.enabled ?? true,
    loop: customisation?.music.loop ?? true,
  });

  // Hydrate accurate client capabilities, session draft, & listen to visibility/resize
  useEffect(() => {
    const sync = () => setCapabilities(getDeviceCapabilities());
    const rafId = requestAnimationFrame(() => {
      sync();
      setCapabilitiesReady(true);
      setIsPastMidnight(
        computeCountdown(UNIVERSE_CONFIG.newYear.countdownTargetIso, Date.now())
          .isPastMidnight
      );
      const draft = submissionService.loadDraft();
      setSessionDraft((prev) => ({
        ...draft,
        bucketList: {
          ...draft.bucketList,
          selectedIds: Array.from(
            new Set([
              ...prev.bucketList.selectedIds,
              ...draft.bucketList.selectedIds,
            ])
          ),
        },
      }));
    });

    const handleVisibility = () => {
      setIsPageVisible(document.visibilityState === "visible");
    };

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", sync);
    window.addEventListener("resize", sync, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      cancelAnimationFrame(rafId);
      mq.removeEventListener("change", sync);
      window.removeEventListener("resize", sync);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const effectiveAssetsReady = assetsReady || !effectiveCapabilities.webglSupported;

  // Throttled cursor & gentle touch parallax (~20Hz max)
  useEffect(() => {
    const emit = (clientX: number, clientY: number) => {
      const now = performance.now();
      if (now - pointerLastRef.current.time < 48) return;
      const nx = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      if (
        Math.abs(nx - pointerLastRef.current.x) < 0.03 &&
        Math.abs(ny - pointerLastRef.current.y) < 0.03
      ) {
        return;
      }
      pointerLastRef.current = { time: now, x: nx, y: ny };
      setPointer({ x: nx, y: ny });
    };

    const handlePointerMove = (e: PointerEvent) => {
      emit(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!e.touches[0]) return;
      emit(e.touches[0].clientX, e.touches[0].clientY);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  // Phase 1 Portal fly-through animation loop (visibility-safe + wall-clock recovery)
  useEffect(() => {
    if (stage !== "portal") return;
    let rafId = 0;
    let done = false;
    const duration = effectiveCapabilities.prefersReducedMotion ? 650 : 1950;
    let elapsed = 0;
    let last = performance.now();

    const finish = () => {
      if (done) return;
      done = true;
      celebrationStartedRef.current = false;
      setNewYearPhase("approaching-2026");
      setMorphProgress(0);
      setApproachProgress(0);
      setStage("newyear");
    };

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - last));
      last = now;
      if (!document.hidden) elapsed += dt;
      const t = Math.min(1, elapsed / duration);
      setPortalProgress(t);
      if (t < 1 && !done) {
        rafId = requestAnimationFrame(tick);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(tick);
    const hardTimeout = window.setTimeout(finish, duration + 1800);
    return () => {
      done = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(hardTimeout);
    };
  }, [effectiveCapabilities.prefersReducedMotion, stage]);

  // Start the 6 -> 7 crack, swirl, and 2027 celebration choreography
  const startCelebrationSequence = useCallback(() => {
    if (celebrationStartedRef.current) return;
    celebrationStartedRef.current = true;
    setNewYearPhase("cracking-6");
  }, []);

  // Approach 2026 & auto-trigger celebration if past midnight
  useEffect(() => {
    if (stage !== "newyear" || newYearPhase !== "approaching-2026") return;

    let rafId = 0;
    let done = false;
    let elapsed = 0;
    let last = performance.now();
    const approachMs = effectiveCapabilities.prefersReducedMotion ? 650 : 2000;

    const finish = () => {
      if (done) return;
      done = true;
      if (celebrationStartedRef.current) return;
      const past = computeCountdown(
        UNIVERSE_CONFIG.newYear.countdownTargetIso,
        Date.now()
      ).isPastMidnight;
      setIsPastMidnight(past);

      if (past) {
        startCelebrationSequence();
      } else {
        setNewYearPhase((prev) =>
          prev === "approaching-2026" ? "countdown-idle" : prev
        );
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - last));
      last = now;
      if (!document.hidden) elapsed += dt;
      const t = Math.min(1, elapsed / approachMs);
      setApproachProgress(t);
      if (t < 1 && !done) {
        rafId = requestAnimationFrame(tick);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(tick);
    const hardTimeout = window.setTimeout(finish, approachMs + 1800);
    return () => {
      done = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(hardTimeout);
    };
  }, [
    effectiveCapabilities.prefersReducedMotion,
    newYearPhase,
    stage,
    startCelebrationSequence,
  ]);

  const isMorphing =
    stage === "newyear" &&
    (newYearPhase === "cracking-6" || newYearPhase === "reconstructing-7");

  // Morph 6 -> 7 particle choreography
  useEffect(() => {
    if (!isMorphing) return;

    let rafId = 0;
    let done = false;
    let switchedPhase = false;
    const duration = effectiveCapabilities.prefersReducedMotion ? 850 : 3000;
    let elapsed = 0;
    let last = performance.now();

    const finish = () => {
      if (done) return;
      done = true;
      setMorphProgress(1);
      setNewYearPhase("celebrating-2027");
    };

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - last));
      last = now;
      if (!document.hidden) elapsed += dt;
      const t = Math.min(1, elapsed / duration);
      setMorphProgress(t);

      if (t >= 0.35 && !switchedPhase) {
        switchedPhase = true;
        setNewYearPhase("reconstructing-7");
      }

      if (t < 1 && !done) {
        rafId = requestAnimationFrame(tick);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(tick);
    const hardTimeout = window.setTimeout(finish, duration + 2000);
    return () => {
      done = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(hardTimeout);
    };
  }, [effectiveCapabilities.prefersReducedMotion, isMorphing]);

  // Phase 2: Cinematic chapter transition from Hero -> Memory Gallery
  useEffect(() => {
    if (stage !== "story-transition") return;

    let rafId = 0;
    let done = false;
    const duration = effectiveCapabilities.prefersReducedMotion ? 750 : 2500;
    let elapsed = 0;
    let last = performance.now();

    const finish = () => {
      if (done) return;
      done = true;
      setStage("memories-gallery");
    };

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - last));
      last = now;
      if (!document.hidden) elapsed += dt;
      const t = Math.min(1, elapsed / duration);
      setStoryTransitionProgress(t);
      if (t < 1 && !done) {
        rafId = requestAnimationFrame(tick);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(tick);
    const hardTimeout = window.setTimeout(finish, duration + 1800);
    return () => {
      done = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(hardTimeout);
    };
  }, [effectiveCapabilities.prefersReducedMotion, stage]);

  // Phase 2: Envelope opening animation
  useEffect(() => {
    if (stage !== "love-letter" || envelopeState !== "opening") return;

    let rafId = 0;
    let done = false;
    const duration = effectiveCapabilities.prefersReducedMotion ? 350 : 1450;
    let elapsed = 0;
    let last = performance.now();

    const finish = () => {
      if (done) return;
      done = true;
      setEnvelopeOpenProgress(1);
      setEnvelopeState("opened");
    };

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - last));
      last = now;
      if (!document.hidden) elapsed += dt;
      const t = Math.min(1, elapsed / duration);
      setEnvelopeOpenProgress(t);
      if (t < 1 && !done) {
        rafId = requestAnimationFrame(tick);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(tick);
    const hardTimeout = window.setTimeout(finish, duration + 1500);
    return () => {
      done = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(hardTimeout);
    };
  }, [effectiveCapabilities.prefersReducedMotion, envelopeState, stage]);

  // Phase 3: Gift box ribbon untie & reveal animation
  useEffect(() => {
    if (stage !== "gift-box" || !giftOpen) return;

    let rafId = 0;
    let elapsed = 0;
    let last = performance.now();
    const duration = effectiveCapabilities.prefersReducedMotion ? 350 : 1550;

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - last));
      last = now;
      if (!document.hidden) elapsed += dt;
      const t = Math.min(1, elapsed / duration);
      setGiftOpenProgress(t);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [effectiveCapabilities.prefersReducedMotion, giftOpen, stage]);

  const handleMidnightReached = useCallback(() => {
    setIsPastMidnight(true);
    if (stage === "newyear") {
      startCelebrationSequence();
    }
  }, [stage, startCelebrationSequence]);

  const handleReplay = useCallback(() => {
    celebrationStartedRef.current = false;
    setHoldProgress(0);
    setPortalProgress(0);
    setMorphProgress(0);
    setApproachProgress(0);
    setStoryTransitionProgress(0);
    setSelectedMemoryId(null);
    setEnvelopeState("sealed");
    setEnvelopeOpenProgress(0);
    setGiftOpen(false);
    setGiftOpenProgress(0);
    setGiftBiggestSurprise(false);
    setNewYearPhase("approaching-2026");
    setStage("unlock");
  }, []);

  const enterStoryTransition = useCallback(() => {
    setStoryTransitionProgress(0);
    setSelectedMemoryId(null);
    setStage("story-transition");
  }, []);

  const enterLetter = useCallback(() => {
    setEnvelopeState("sealed");
    setEnvelopeOpenProgress(0);
    setStage("love-letter");
  }, []);

  const handleTapSeal = useCallback(() => {
    if (envelopeState === "sealed") {
      setEnvelopeOpenProgress(0);
      setEnvelopeState("opening");
    }
  }, [envelopeState]);

  const handleReplayLetter = useCallback(() => {
    setEnvelopeOpenProgress(0);
    setEnvelopeState("opening");
  }, []);

  const updateSessionDraft = useCallback(
    (partial: Partial<Phase3SessionSubmission>) => {
      const next = submissionService.saveDraft(partial);
      setSessionDraft(next);
    },
    []
  );

  const handlePullGiftRibbon = useCallback(() => {
    if (!giftOpen) {
      setGiftOpenProgress(0);
      setGiftOpen(true);
    }
  }, [giftOpen]);

  const isPhase2Stage =
    stage === "story-transition" ||
    stage === "memories-gallery" ||
    stage === "love-letter" ||
    stage === "phase2-ending";

  const isPhase3Stage =
    stage === "quiz-entrance" ||
    stage === "love-quiz" ||
    stage === "gift-box" ||
    stage === "bucket-list" ||
    stage === "phase3-ending" ||
    stage === "our-forever";

  const isBrightWorld =
    (stage === "newyear" && newYearPhase === "celebrating-2027") ||
    stage === "hero" ||
    isPhase2Stage ||
    (isPhase3Stage &&
      stage !== "phase3-ending" &&
      stage !== "our-forever");

  const selectedMemory =
    content.memories.find((m) => m.id === selectedMemoryId) ?? null;

  const stageBadge = useMemo(() => {
    const names: Record<ExperienceStage, string> = {
      loading: "Our Universe",
      unlock: "Unlock Heart",
      portal: "Entering 2027",
      newyear:
        newYearPhase === "celebrating-2027" ? "Hello 2027" : "Goodbye 2026",
      hero: "Our Universe 2027",
      "story-transition": "Our Story",
      "memories-gallery": "Our Memories",
      "love-letter": "Love Letter",
      "phase2-ending": "Chapter III",
      "quiz-entrance": "Love Quiz",
      "love-quiz": "Love Quiz",
      "gift-box": "Guddu's Gift",
      "bucket-list": "2027 Dreams",
      "phase3-ending": "Night Sky",
      "our-forever": "Our Forever",
    };
    return names[stage] ?? "Our Universe";
  }, [newYearPhase, stage]);

  const handleToggleTilt = useCallback(async () => {
    if (tiltEnabled) {
      setTiltEnabled(false);
      resetTilt();
      return;
    }
    const granted = await requestTiltPermission();
    if (granted) setTiltEnabled(true);
  }, [requestTiltPermission, resetTilt, tiltEnabled]);

  const handleNavigateStage = useCallback(
    (target: ExperienceStage) => {
      setSelectedMemoryId(null);
      setGiftBiggestSurprise(false);
      if (target === "love-letter") {
        enterLetter();
        return;
      }
      if (target === "our-forever") {
        setFinaleStep("seq1-universe");
        setFinaleHoldProgress(0);
      }
      if (target === "newyear") {
        celebrationStartedRef.current = false;
        setNewYearPhase("approaching-2026");
      }
      setStage(target);
    },
    [enterLetter]
  );

  return (
    <MotionConfig
      reducedMotion={
        effectiveCapabilities.prefersReducedMotion ? "always" : "user"
      }
    >
      <main className="relative min-h-dvh w-full flex flex-col overflow-x-hidden">
      {/* Persistent adaptive 3D WebGL stage */}
      {capabilitiesReady && (
        <UniverseCanvas
          stage={stage}
          isPageVisible={isPageVisible}
          content={content}
          holdProgress={holdProgress}
          portalProgress={portalProgress}
          newYearPhase={newYearPhase}
          morphProgress={morphProgress}
          approachProgress={approachProgress}
          storyTransitionProgress={storyTransitionProgress}
          galleryActiveIndex={galleryActiveIndex}
          selectedMemoryId={selectedMemoryId}
          envelopeState={envelopeState}
          envelopeOpenProgress={envelopeOpenProgress}
          giftOpen={giftOpen}
          giftOpenProgress={giftOpenProgress}
          giftBiggestSurprise={giftBiggestSurprise}
          finaleStep={finaleStep}
          finaleHoldProgress={finaleHoldProgress}
          midnightUnlocked={midnightUnlocked}
          pointer={effectivePointer}
          capabilities={effectiveCapabilities}
          autoAdaptQuality={qualityMode === "auto"}
          onPerformanceDowngrade={() =>
            setPerfDowngradeSteps((prev) => Math.min(2, prev + 1))
          }
          onSelectMemory={(id) => {
            const idx = content.memories.findIndex((m) => m.id === id);
            if (idx >= 0) setGalleryActiveIndex(idx);
            setSelectedMemoryId(id);
          }}
          onTapSeal={handleTapSeal}
          onPullGiftRibbon={handlePullGiftRibbon}
          onCanvasReady={() => setAssetsReady(true)}
          onWebGLError={() => setWebglLost(true)}
          onWebGLRestore={() => setWebglLost(false)}
        />
      )}

      {/* Atmospheric aurora fallback, floating rose petals, stars, film grain */}
      <BackgroundEffects
        stage={stage}
        isBrightWorld={isBrightWorld}
        petalCount={effectiveCapabilities.petalCount}
        pointer={effectivePointer}
        reducedMotion={effectiveCapabilities.prefersReducedMotion}
        webglSupported={effectiveCapabilities.webglSupported}
      />

      {/* Reserved Non-Overlapping Mobile Control Header & Collapsible Menu */}
      {stage !== "loading" && (
        <MobileControlHeader
          stage={stage}
          stageBadge={stageBadge}
          isBrightWorld={isBrightWorld}
          music={music}
          qualityMode={qualityMode}
          effectiveTier={effectiveCapabilities.tier}
          reducedMotionOverride={effectiveCapabilities.prefersReducedMotion}
          tiltEnabled={tiltEnabled}
          tiltSupported={tiltSupported}
          onReplay={handleReplay}
          onNavigateStage={handleNavigateStage}
          onToggleTilt={() => void handleToggleTilt()}
          onToggleReducedMotion={() => setReducedMotionOverride((prev) => !prev)}
          onChangeQuality={(mode) => {
            setPerfDowngradeSteps(0);
            setQualityMode(mode);
          }}
        />
      )}

      <RomanticMicroInteractions
        enabled={isPhase2Stage || isPhase3Stage}
        reducedMotion={effectiveCapabilities.prefersReducedMotion}
        isTouchDevice={effectiveCapabilities.isTouchDevice}
      />

      {/* Stage Overlays inside Flexbox Layout Region below Header */}
      <div className="relative z-20 flex-1 w-full flex flex-col min-h-0">
        <AnimatePresence mode="wait">
          {stage === "loading" && (
            <LoadingScreen
              key="loading"
              assetsReady={effectiveAssetsReady}
              webglSupported={effectiveCapabilities.webglSupported}
              onComplete={() => setStage("unlock")}
            />
          )}

          {stage === "unlock" && (
            <HeartUnlock
              key="unlock"
              holdProgress={holdProgress}
              onHoldProgressChange={setHoldProgress}
              onUnlockComplete={() => setStage("portal")}
              webglSupported={effectiveCapabilities.webglSupported}
              reducedMotion={effectiveCapabilities.prefersReducedMotion}
              girlfriendName={customisation?.girlfriendName}
              welcomeGreeting={customisation?.welcomeGreeting}
              welcomeSubtitle={customisation?.welcomeSubtitle}
            />
          )}

          {stage === "portal" && (
            <PortalTransitionOverlay
              key="portal"
              progress={portalProgress}
              onSkip={() => {
                celebrationStartedRef.current = false;
                setNewYearPhase("approaching-2026");
                setMorphProgress(0);
                setApproachProgress(0);
                setStage("newyear");
              }}
            />
          )}

          {stage === "newyear" && (
            <NewYearTransitionOverlay
              key="newyear"
              phase={newYearPhase}
              isPastMidnight={isPastMidnight}
              webglSupported={effectiveCapabilities.webglSupported}
              girlfriendName={customisation?.girlfriendName}
              preMidnightQuote={customisation?.newYearQuote}
              celebrationHeading={customisation?.newYearCelebrationHeading}
              celebrationLines={customisation?.newYearCelebrationLines}
              onTriggerPreview={startCelebrationSequence}
              onMidnightReached={handleMidnightReached}
              onSkipMorph={() => {
                setMorphProgress(1);
                setNewYearPhase("celebrating-2027");
              }}
              onContinueToHero={() => setStage("hero")}
            />
          )}

        {stage === "hero" && (
          <RomanticHero
            key="hero"
            pointer={effectivePointer}
            webglSupported={effectiveCapabilities.webglSupported}
            reducedMotion={effectiveCapabilities.prefersReducedMotion}
            girlfriendName={customisation?.girlfriendName}
            authorName={customisation?.authorName}
            heading={customisation?.heroTitle}
            subtitle={customisation?.heroSubtitle}
            quotes={Array.from(
              new Set([
                ...content.quotes.romanticQuotes,
                ...phase3Content.wishes27.map((w) => w.text),
              ])
            )}
            onExploreStory={enterStoryTransition}
          />
        )}

        {stage === "story-transition" && (
          <StoryTransitionOverlay
            key="story-transition"
            quotes={content.quotes}
            progress={storyTransitionProgress}
            onSkip={() => setStage("memories-gallery")}
          />
        )}

        {stage === "memories-gallery" && (
          <MemoryGalleryOverlay
            key="memories-gallery"
            memories={content.memories}
            quotes={content.quotes}
            activeIndex={galleryActiveIndex}
            selectedMemory={selectedMemory}
            webglSupported={effectiveCapabilities.webglSupported}
            onActiveIndexChange={setGalleryActiveIndex}
            onSelectMemory={(mem) => setSelectedMemoryId(mem ? mem.id : null)}
            onContinueToLetter={enterLetter}
          />
        )}

        {stage === "love-letter" && (
          <LoveLetterOverlay
            key="love-letter"
            letter={content.loveLetter}
            envelopeState={envelopeState}
            webglSupported={effectiveCapabilities.webglSupported}
            reducedMotion={effectiveCapabilities.prefersReducedMotion}
            onTapSeal={handleTapSeal}
            onReplayLetter={handleReplayLetter}
            onContinueToEnding={() => setStage("phase2-ending")}
          />
        )}

        {stage === "phase2-ending" && (
          <Phase2EndingOverlay
            key="phase2-ending"
            quotes={content.quotes}
            onPlayQuiz={() => setStage("quiz-entrance")}
          />
        )}

        {/* PHASE 3 STAGES */}
        {stage === "quiz-entrance" && (
          <QuizEntranceOverlay
            key="quiz-entrance"
            webglSupported={effectiveCapabilities.webglSupported}
            onStartQuiz={() => setStage("love-quiz")}
            onSkipToGift={() => setStage("gift-box")}
          />
        )}

        {stage === "love-quiz" && (
          <LoveQuiz
            key="love-quiz"
            questions={phase3Content.quizQuestions}
            initialAnswers={sessionDraft.quizAnswers}
            sessionId={sessionDraft.sessionId}
            dbConfigured={dbConfigured}
            authorName={customisation?.authorName}
            onAnswersChange={(quizAnswers) => updateSessionDraft({ quizAnswers })}
            onCompleteToGift={() => setStage("gift-box")}
          />
        )}

        {stage === "gift-box" && (
          <GiftBoxOverlay
            key="gift-box"
            isOpen={giftOpen}
            webglSupported={effectiveCapabilities.webglSupported}
            biggestSurpriseActive={giftBiggestSurprise}
            onBiggestSurpriseChange={setGiftBiggestSurprise}
            onPullRibbon={handlePullGiftRibbon}
            onReplayGift={() => {
              setGiftBiggestSurprise(false);
              setGiftOpen(false);
              setGiftOpenProgress(0);
            }}
            onContinueToDreams={() => {
              setGiftBiggestSurprise(false);
              setStage("bucket-list");
            }}
          />
        )}

        {stage === "bucket-list" && (
          <BucketListChapter
            key="bucket-list"
            items={phase3Content.bucketListItems}
            selection={sessionDraft.bucketList}
            onUpdateSelection={(bucketList) => {
              updateSessionDraft({ bucketList });
              void submissionService.syncBucketList(bucketList, dbConfigured);
            }}
            onSubmitSelection={async (bucketList) => {
              updateSessionDraft({ bucketList });
              return submissionService.submitBucketList(bucketList, dbConfigured);
            }}
            onContinueToEnding={() => setStage("phase3-ending")}
          />
        )}

        {stage === "phase3-ending" && (
          <Phase3EndingOverlay
            key="phase3-ending"
            finalCelebrationMessage={customisation?.finalCelebrationMessage}
            onTakeToForever={() => {
              setFinaleStep("seq1-universe");
              setFinaleHoldProgress(0);
              setStage("our-forever");
            }}
          />
        )}

        {stage === "our-forever" && (
          <GrandFinaleOverlay
            key="our-forever"
            step={finaleStep}
            onStepChange={setFinaleStep}
            holdProgress={finaleHoldProgress}
            onHoldProgressChange={setFinaleHoldProgress}
            girlfriendName={
              customisation?.girlfriendName ??
              UNIVERSE_CONFIG.partner.girlfriendName
            }
            authorName={
              customisation?.authorName ?? UNIVERSE_CONFIG.partner.authorName
            }
            finaleFinalMessage={
              customisation?.finaleFinalMessage ?? DEFAULT_FINALE_FINAL_MESSAGE
            }
            finalCelebrationMessage={
              customisation?.finalCelebrationMessage ??
              "Out of billions of people, I would still choose you."
            }
            certificateQuote={
              customisation?.certificateQuote ??
              "Out of billions of people, in this lifetime and every other, my heart chooses you."
            }
            serverNowMs={customisation?.serverNowMs ?? 0}
            initialMidnightUnlocked={midnightUnlocked}
            initialMidnightMessage={
              customisation?.midnightSurpriseMessage ?? ""
            }
            initialMidnightPhotoSrc={
              customisation?.midnightSurprisePhotoSrc ?? ""
            }
            webglSupported={effectiveCapabilities.webglSupported}
            reducedMotion={effectiveCapabilities.prefersReducedMotion}
            onMidnightUnlockedChange={setMidnightUnlocked}
            onReplayStory={handleReplay}
            onViewMemories={() => {
              setSelectedMemoryId(null);
              setStage("memories-gallery");
            }}
          />
        )}
        </AnimatePresence>
      </div>
    </main>
    </MotionConfig>
  );
}

"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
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
import { MusicController } from "@/components/MusicController";
import { RomanticMicroInteractions } from "@/components/RomanticMicroInteractions";
import { StoryTransitionOverlay } from "@/components/StoryTransition";
import { MemoryGalleryOverlay } from "@/components/MemoryGallery";
import { LoveBookOverlay } from "@/components/LoveBook";
import { LoveLetterOverlay, type EnvelopeState } from "@/components/LoveLetter";
import { Phase2EndingOverlay } from "@/components/Phase2Ending";
import { QuizEntranceOverlay } from "@/components/phase3/QuizEntrance";
import { LoveQuiz } from "@/components/phase3/LoveQuiz";
import { MiniGamesChapter } from "@/components/phase3/MiniGames";
import { WishingGardenOverlay } from "@/components/phase3/WishingGarden";
import { ScratchCardsChapter } from "@/components/phase3/ScratchCards";
import { GiftBoxOverlay } from "@/components/phase3/GiftBox";
import { OpenWhenLettersChapter } from "@/components/phase3/OpenWhenLetters";
import { HerPersonalReplyChapter } from "@/components/phase3/HerPersonalReply";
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
  NewYearWish27,
  Phase3ContentBundle,
  Phase3SessionSubmission,
  RoseReason,
  SubmissionStatus,
} from "@/types/phase3";
import type {
  DeviceCapabilities,
  ExperienceStage,
  NewYearPhase,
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

const INITIAL_SUBMISSION_STATUS: SubmissionStatus = {
  state: "idle",
  mode: "local-preview",
  message: "",
  updatedAt: null,
  submissionId: null,
};

export function UniverseExperience({
  content,
  phase3Content,
  hasCustomAudioFile,
  hasCoverArt,
  hasPageTurnSfx,
  dbConfigured = false,
  customisation,
}: UniverseExperienceProps) {
  const [capabilities, setCapabilities] = useState<DeviceCapabilities>(() =>
    getDefaultDeviceCapabilities()
  );
  const [capabilitiesReady, setCapabilitiesReady] = useState(false);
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
  const [bookOpen, setBookOpen] = useState(false);
  const [bookPage, setBookPage] = useState(0);
  const [bookDragPreview, setBookDragPreview] = useState(0);
  const [envelopeState, setEnvelopeState] = useState<EnvelopeState>("sealed");
  const [envelopeOpenProgress, setEnvelopeOpenProgress] = useState(0);
  const [isMusicMuted, setIsMusicMuted] = useState(false);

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
      bucketList: { ...DEFAULT_BUCKET_LIST, selectedIds: [], customIdeas: [] },
      submittedAt: null,
    })
  );
  const [submissionStatus, setSubmissionStatus] = useState<SubmissionStatus>(
    INITIAL_SUBMISSION_STATUS
  );
  const [activeWishId, setActiveWishId] = useState<string | null>(null);
  const [giftOpen, setGiftOpen] = useState(false);
  const [giftOpenProgress, setGiftOpenProgress] = useState(0);
  const [selectedRoseId, setSelectedRoseId] = useState<string | null>(
    phase3Content.giftBox.roses[0]?.id ?? null
  );

  // Phase 5 Grand Finale state
  const [finaleStep, setFinaleStep] = useState<GrandFinaleStep>("seq1-universe");
  const [finaleMemoryIndex, setFinaleMemoryIndex] = useState(0);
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
  const {
    tilt,
    needsPermission: needsTiltPermission,
    requestTiltPermission,
  } = useDeviceTilt(capabilitiesReady && !capabilities.prefersReducedMotion);
  const celebrationStartedRef = useRef(false);

  const effectivePointer: PointerOffset = useMemo(
    () => ({
      x: Math.max(-1, Math.min(1, pointer.x * 0.75 + tilt.x * 0.45)),
      y: Math.max(-1, Math.min(1, pointer.y * 0.75 + tilt.y * 0.45)),
    }),
    [pointer.x, pointer.y, tilt.x, tilt.y]
  );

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
      setSessionDraft(draft);
      if (draft.submittedAt) {
        setSubmissionStatus({
          state: "preview_saved",
          mode: submissionService.mode,
          message:
            "Preview Mode: Sealed in temporary session memory. Live delivery to Akash activates in Phase 4.",
          updatedAt: draft.submittedAt,
          submissionId: `preview-${draft.sessionId.slice(0, 8)}`,
        });
      }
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

  const effectiveAssetsReady = assetsReady || !capabilities.webglSupported;

  // Smooth cursor & gentle touch parallax
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      setPointer({ x: nx, y: ny });
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!e.touches[0]) return;
      const nx = (e.touches[0].clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.touches[0].clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      setPointer({ x: nx, y: ny });
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  // Phase 1 Portal fly-through animation loop
  useEffect(() => {
    if (stage !== "portal") return;
    let rafId = 0;
    const duration = capabilities.prefersReducedMotion ? 750 : 2100;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setPortalProgress(t);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        celebrationStartedRef.current = false;
        setNewYearPhase("approaching-2026");
        setMorphProgress(0);
        setApproachProgress(0);
        setStage("newyear");
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [capabilities.prefersReducedMotion, stage]);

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
    const start = performance.now();
    const approachMs = capabilities.prefersReducedMotion ? 700 : 2200;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / approachMs);
      setApproachProgress(t);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        const past = computeCountdown(
          UNIVERSE_CONFIG.newYear.countdownTargetIso,
          Date.now()
        ).isPastMidnight;
        setIsPastMidnight(past);

        if (past) {
          startCelebrationSequence();
        } else {
          setNewYearPhase("countdown-idle");
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [capabilities.prefersReducedMotion, newYearPhase, stage, startCelebrationSequence]);

  const isMorphing =
    stage === "newyear" &&
    (newYearPhase === "cracking-6" || newYearPhase === "reconstructing-7");

  // Morph 6 -> 7 particle choreography
  useEffect(() => {
    if (!isMorphing) return;

    let rafId = 0;
    let switchedPhase = false;
    const duration = capabilities.prefersReducedMotion ? 900 : 3200;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setMorphProgress(t);

      if (t >= 0.35 && !switchedPhase) {
        switchedPhase = true;
        setNewYearPhase("reconstructing-7");
      }

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setNewYearPhase("celebrating-2027");
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [capabilities.prefersReducedMotion, isMorphing]);

  // Phase 2: Cinematic chapter transition from Hero -> Memory Gallery
  useEffect(() => {
    if (stage !== "story-transition") return;

    let rafId = 0;
    const duration = capabilities.prefersReducedMotion ? 850 : 2700;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setStoryTransitionProgress(t);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setStage("memories-gallery");
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [capabilities.prefersReducedMotion, stage]);

  // Phase 2: Envelope opening animation
  useEffect(() => {
    if (stage !== "love-letter" || envelopeState !== "opening") return;

    let rafId = 0;
    const duration = capabilities.prefersReducedMotion ? 400 : 1550;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setEnvelopeOpenProgress(t);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setEnvelopeState("opened");
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [capabilities.prefersReducedMotion, envelopeState, stage]);

  // Phase 3: Gift box ribbon untie & bouquet bloom animation
  useEffect(() => {
    if (stage !== "gift-box" || !giftOpen) return;

    let rafId = 0;
    const duration = capabilities.prefersReducedMotion ? 400 : 1650;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setGiftOpenProgress(t);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [capabilities.prefersReducedMotion, giftOpen, stage]);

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
    setBookOpen(false);
    setBookPage(0);
    setEnvelopeState("sealed");
    setEnvelopeOpenProgress(0);
    setGiftOpen(false);
    setGiftOpenProgress(0);
    setNewYearPhase("approaching-2026");
    setStage("unlock");
  }, []);

  const enterStoryTransition = useCallback(() => {
    setStoryTransitionProgress(0);
    setSelectedMemoryId(null);
    setStage("story-transition");
  }, []);

  const enterBook = useCallback(() => {
    setSelectedMemoryId(null);
    setBookOpen(false);
    setBookPage(0);
    setStage("love-book");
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

  const handleDiscoverWish = useCallback(
    (wish: NewYearWish27) => {
      setActiveWishId(wish.id);
      if (!sessionDraft.discoveredWishIds.includes(wish.id)) {
        updateSessionDraft({
          discoveredWishIds: [...sessionDraft.discoveredWishIds, wish.id],
        });
      }
    },
    [sessionDraft.discoveredWishIds, updateSessionDraft]
  );

  const handleRevealAllWishes = useCallback(() => {
    const allIds = phase3Content.wishes27.map((w) => w.id);
    updateSessionDraft({ discoveredWishIds: allIds });
    if (!activeWishId && phase3Content.wishes27[0]) {
      setActiveWishId(phase3Content.wishes27[0].id);
    }
  }, [activeWishId, phase3Content.wishes27, updateSessionDraft]);

  const handlePullGiftRibbon = useCallback(() => {
    if (!giftOpen) {
      setGiftOpenProgress(0);
      setGiftOpen(true);
    }
  }, [giftOpen]);

  const handleSelectRose = useCallback((rose: RoseReason) => {
    setSelectedRoseId(rose.id);
  }, []);

  const isPhase2Stage =
    stage === "story-transition" ||
    stage === "memories-gallery" ||
    stage === "love-book" ||
    stage === "love-letter" ||
    stage === "phase2-ending";

  const isPhase3Stage =
    stage === "quiz-entrance" ||
    stage === "love-quiz" ||
    stage === "mini-games" ||
    stage === "wishing-garden" ||
    stage === "scratch-cards" ||
    stage === "gift-box" ||
    stage === "open-when" ||
    stage === "her-reply" ||
    stage === "bucket-list" ||
    stage === "phase3-ending" ||
    stage === "our-forever";

  const isBrightWorld =
    (stage === "newyear" && newYearPhase === "celebrating-2027") ||
    stage === "hero" ||
    isPhase2Stage ||
    (isPhase3Stage &&
      stage !== "wishing-garden" &&
      stage !== "phase3-ending" &&
      stage !== "our-forever");

  const selectedMemory =
    content.memories.find((m) => m.id === selectedMemoryId) ?? null;

  const activeWish =
    phase3Content.wishes27.find((w) => w.id === activeWishId) ?? null;

  const selectedRose =
    phase3Content.giftBox.roses.find((r) => r.id === selectedRoseId) ?? null;

  const showPhase2Nav =
    stage === "memories-gallery" ||
    stage === "love-book" ||
    stage === "love-letter" ||
    stage === "phase2-ending";

  const showPhase3Nav =
    stage === "love-quiz" ||
    stage === "mini-games" ||
    stage === "wishing-garden" ||
    stage === "scratch-cards" ||
    stage === "gift-box" ||
    stage === "open-when" ||
    stage === "her-reply" ||
    stage === "bucket-list";

  return (
    <main className="relative min-h-dvh w-full overflow-x-hidden">
      {/* Persistent adaptive 3D WebGL stage */}
      {capabilitiesReady && (
        <UniverseCanvas
          stage={stage}
          isPageVisible={isPageVisible}
          content={content}
          phase3Content={phase3Content}
          holdProgress={holdProgress}
          portalProgress={portalProgress}
          newYearPhase={newYearPhase}
          morphProgress={morphProgress}
          approachProgress={approachProgress}
          storyTransitionProgress={storyTransitionProgress}
          galleryActiveIndex={galleryActiveIndex}
          selectedMemoryId={selectedMemoryId}
          bookOpen={bookOpen}
          bookPage={bookPage}
          bookDragPreview={bookDragPreview}
          envelopeState={envelopeState}
          envelopeOpenProgress={envelopeOpenProgress}
          discoveredWishIds={sessionDraft.discoveredWishIds}
          activeWishId={activeWishId}
          giftOpen={giftOpen}
          giftOpenProgress={giftOpenProgress}
          selectedRoseId={selectedRoseId}
          finaleStep={finaleStep}
          finaleMemoryIndex={finaleMemoryIndex}
          finaleHoldProgress={finaleHoldProgress}
          midnightUnlocked={midnightUnlocked}
          pointer={effectivePointer}
          capabilities={capabilities}
          onSelectMemory={(id) => {
            const idx = content.memories.findIndex((m) => m.id === id);
            if (idx >= 0) setGalleryActiveIndex(idx);
            setSelectedMemoryId(id);
          }}
          onToggleBookOpen={() => setBookOpen((prev) => !prev)}
          onTapSeal={handleTapSeal}
          onSelectWish={handleDiscoverWish}
          onPullGiftRibbon={handlePullGiftRibbon}
          onSelectRose={handleSelectRose}
          onCanvasReady={() => setAssetsReady(true)}
          onWebGLError={() =>
            setCapabilities((prev) => ({
              ...prev,
              webglSupported: false,
              tier: "minimal",
            }))
          }
        />
      )}

      {/* Atmospheric aurora fallback, floating rose petals, stars, film grain */}
      <BackgroundEffects
        stage={stage}
        isBrightWorld={isBrightWorld}
        petalCount={capabilities.petalCount}
        pointer={effectivePointer}
        reducedMotion={capabilities.prefersReducedMotion}
        webglSupported={capabilities.webglSupported}
      />

      {/* Optional Motion Permission Button (iOS Safari only, never auto-prompted) */}
      {needsTiltPermission && stage !== "loading" && (
        <button
          type="button"
          onClick={() => void requestTiltPermission()}
          className="fixed bottom-4 left-4 z-40 liquid-glass-pill min-h-[44px] rounded-full px-3.5 py-2 text-[11px] font-sans text-[#FFE4EF] cursor-pointer"
          style={{
            marginBottom: "env(safe-area-inset-bottom)",
            marginLeft: "env(safe-area-inset-left)",
          }}
        >
          Enable Phone Tilt Glow ✨
        </button>
      )}

      {/* Romantic micro-interactions (tap hearts, cursor sparkles, shooting stars) */}
      <RomanticMicroInteractions
        enabled={isPhase2Stage || isPhase3Stage}
        reducedMotion={capabilities.prefersReducedMotion}
        isTouchDevice={capabilities.isTouchDevice}
      />

      {/* Discreet Phase 2 Chapter Switcher */}
      {showPhase2Nav && (
        <nav
          aria-label="Story Chapters"
          className="fixed top-4 left-4 sm:top-6 sm:left-6 z-40 flex items-center gap-1 rounded-full liquid-glass-light px-2 py-1 text-[11px] font-sans font-medium text-[#261327] max-w-[calc(100vw-8.5rem)] overflow-x-auto"
          style={{
            marginTop: "env(safe-area-inset-top)",
            marginLeft: "env(safe-area-inset-left)",
          }}
        >
          {[
            { id: "hero" as const, label: "2027" },
            { id: "memories-gallery" as const, label: "Gallery" },
            { id: "love-book" as const, label: "Book" },
            { id: "love-letter" as const, label: "Letter" },
          ].map((item) => {
            const active = stage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "love-book") enterBook();
                  else if (item.id === "love-letter") enterLetter();
                  else {
                    setSelectedMemoryId(null);
                    setStage(item.id);
                  }
                }}
                className={`min-h-[38px] rounded-full px-3 py-1 transition-all cursor-pointer shrink-0 ${
                  active
                    ? "bg-[#D6336C] text-[#FFF8FB]"
                    : "text-[#261327]/75 hover:text-[#D6336C]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}

      {/* Discreet Phase 3 Chapter Switcher */}
      {showPhase3Nav && (
        <nav
          aria-label="Phase 3 Chapters"
          className={`fixed top-4 left-4 sm:top-6 sm:left-6 z-40 flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-sans font-medium max-w-[calc(100vw-8.5rem)] overflow-x-auto ${
            isBrightWorld
              ? "liquid-glass-light text-[#261327]"
              : "liquid-glass-pill text-[#FFF8FB]"
          }`}
          style={{
            marginTop: "env(safe-area-inset-top)",
            marginLeft: "env(safe-area-inset-left)",
          }}
        >
          {[
            { id: "love-quiz" as const, label: "Quiz" },
            { id: "mini-games" as const, label: "Games" },
            { id: "wishing-garden" as const, label: "Wishes" },
            { id: "scratch-cards" as const, label: "Cards" },
            { id: "gift-box" as const, label: "Gift" },
            { id: "open-when" as const, label: "Envelopes" },
            { id: "her-reply" as const, label: "Reply" },
            { id: "bucket-list" as const, label: "Dreams" },
          ].map((item) => {
            const active = stage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStage(item.id)}
                className={`rounded-full px-2.5 py-1 transition-all cursor-pointer shrink-0 ${
                  active
                    ? "bg-[#D6336C] text-[#FFF8FB]"
                    : "opacity-80 hover:opacity-100"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}

      {/* Upgraded Floating Glass Music Player & Replay Controls */}
      <MusicController
        track={content.music}
        hasCustomAudioFile={hasCustomAudioFile}
        hasCoverArt={hasCoverArt}
        isBrightWorld={isBrightWorld}
        onReplay={handleReplay}
        showReplay={stage !== "loading"}
        onMuteChange={setIsMusicMuted}
        enabled={customisation?.music.enabled ?? true}
        loop={customisation?.music.loop ?? true}
      />

      {/* Stage Overlays */}
      <AnimatePresence>
        {stage === "loading" && (
          <LoadingScreen
            key="loading"
            assetsReady={effectiveAssetsReady}
            webglSupported={capabilities.webglSupported}
            onComplete={() => setStage("unlock")}
          />
        )}

        {stage === "unlock" && (
          <HeartUnlock
            key="unlock"
            holdProgress={holdProgress}
            onHoldProgressChange={setHoldProgress}
            onUnlockComplete={() => setStage("portal")}
            webglSupported={capabilities.webglSupported}
            reducedMotion={capabilities.prefersReducedMotion}
            girlfriendName={customisation?.girlfriendName}
            welcomeGreeting={customisation?.welcomeGreeting}
            welcomeSubtitle={customisation?.welcomeSubtitle}
          />
        )}

        {stage === "portal" && (
          <PortalTransitionOverlay key="portal" progress={portalProgress} />
        )}

        {stage === "newyear" && (
          <NewYearTransitionOverlay
            key="newyear"
            phase={newYearPhase}
            isPastMidnight={isPastMidnight}
            webglSupported={capabilities.webglSupported}
            girlfriendName={customisation?.girlfriendName}
            preMidnightQuote={customisation?.newYearQuote}
            celebrationHeading={customisation?.newYearCelebrationHeading}
            celebrationLines={customisation?.newYearCelebrationLines}
            onTriggerPreview={startCelebrationSequence}
            onMidnightReached={handleMidnightReached}
            onContinueToHero={() => setStage("hero")}
          />
        )}

        {stage === "hero" && (
          <RomanticHero
            key="hero"
            pointer={effectivePointer}
            webglSupported={capabilities.webglSupported}
            reducedMotion={capabilities.prefersReducedMotion}
            girlfriendName={customisation?.girlfriendName}
            authorName={customisation?.authorName}
            heading={customisation?.heroTitle}
            subtitle={customisation?.heroSubtitle}
            quotes={content.quotes.romanticQuotes}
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
            webglSupported={capabilities.webglSupported}
            onActiveIndexChange={setGalleryActiveIndex}
            onSelectMemory={(mem) => setSelectedMemoryId(mem ? mem.id : null)}
            onContinueToBook={enterBook}
          />
        )}

        {stage === "love-book" && (
          <LoveBookOverlay
            key="love-book"
            memories={content.memories}
            quotes={content.quotes}
            isOpen={bookOpen}
            currentPage={bookPage}
            webglSupported={capabilities.webglSupported}
            hasPageTurnSfx={hasPageTurnSfx}
            pageTurnSfxSrc={content.music.pageTurnSfxSrc}
            isMuted={isMusicMuted}
            onOpenBook={() => setBookOpen(true)}
            onPageChange={setBookPage}
            onDragPreviewChange={setBookDragPreview}
            onContinueToLetter={enterLetter}
          />
        )}

        {stage === "love-letter" && (
          <LoveLetterOverlay
            key="love-letter"
            letter={content.loveLetter}
            envelopeState={envelopeState}
            webglSupported={capabilities.webglSupported}
            reducedMotion={capabilities.prefersReducedMotion}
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
            webglSupported={capabilities.webglSupported}
            onStartQuiz={() => setStage("love-quiz")}
            onSkipToGames={() => setStage("mini-games")}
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
            onCompleteToGames={() => setStage("mini-games")}
          />
        )}

        {stage === "mini-games" && (
          <MiniGamesChapter
            key="mini-games"
            memories={content.memories}
            thisOrThatPrompts={phase3Content.thisOrThatPrompts}
            gamePrefs={sessionDraft.gamePreferences}
            reducedMotion={capabilities.prefersReducedMotion}
            onUpdateGamePrefs={(gamePreferences) => {
              updateSessionDraft({ gamePreferences });
              void submissionService.syncGames(
                sessionDraft.sessionId,
                gamePreferences,
                dbConfigured
              );
            }}
            onContinueToGarden={() => setStage("wishing-garden")}
          />
        )}

        {stage === "wishing-garden" && (
          <WishingGardenOverlay
            key="wishing-garden"
            wishes={phase3Content.wishes27}
            discoveredIds={sessionDraft.discoveredWishIds}
            activeWish={activeWish}
            webglSupported={capabilities.webglSupported}
            onDiscoverWish={handleDiscoverWish}
            onRevealAllWishes={handleRevealAllWishes}
            onSubmitPersonalWish={(text) =>
              submissionService.submitWish(text, dbConfigured)
            }
            onContinueToScratchCards={() => setStage("scratch-cards")}
          />
        )}

        {stage === "scratch-cards" && (
          <ScratchCardsChapter
            key="scratch-cards"
            rewards={phase3Content.scratchRewards}
            scratchedIds={sessionDraft.scratchedRewardIds}
            onRevealReward={(id) => {
              if (!sessionDraft.scratchedRewardIds.includes(id)) {
                updateSessionDraft({
                  scratchedRewardIds: [...sessionDraft.scratchedRewardIds, id],
                });
              }
            }}
            onContinueToGiftBox={() => setStage("gift-box")}
          />
        )}

        {stage === "gift-box" && (
          <GiftBoxOverlay
            key="gift-box"
            giftBox={phase3Content.giftBox}
            isOpen={giftOpen}
            selectedRose={selectedRose}
            webglSupported={capabilities.webglSupported}
            onPullRibbon={handlePullGiftRibbon}
            onSelectRose={handleSelectRose}
            onContinueToOpenWhen={() => setStage("open-when")}
          />
        )}

        {stage === "open-when" && (
          <OpenWhenLettersChapter
            key="open-when"
            letters={phase3Content.openWhenLetters}
            openedIds={sessionDraft.openedEnvelopeIds}
            onOpenLetter={(id) => {
              if (!sessionDraft.openedEnvelopeIds.includes(id)) {
                updateSessionDraft({
                  openedEnvelopeIds: [...sessionDraft.openedEnvelopeIds, id],
                });
              }
            }}
            onContinueToReply={() => setStage("her-reply")}
          />
        )}

        {stage === "her-reply" && (
          <HerPersonalReplyChapter
            key="her-reply"
            sessionDraft={sessionDraft}
            submissionStatus={submissionStatus}
            dbConfigured={dbConfigured}
            authorName={customisation?.authorName}
            onReplyChange={(personalReply) =>
              updateSessionDraft({ personalReply })
            }
            onClearDraft={() => {
              const cleared = submissionService.clearDraft();
              setSessionDraft(cleared);
              setSubmissionStatus(INITIAL_SUBMISSION_STATUS);
            }}
            onSubmissionStatusChange={setSubmissionStatus}
            onContinueToBucketList={() => setStage("bucket-list")}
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
            onContinueToEnding={() => setStage("phase3-ending")}
          />
        )}

        {stage === "phase3-ending" && (
          <Phase3EndingOverlay
            key="phase3-ending"
            finalCelebrationMessage={customisation?.finalCelebrationMessage}
            onTakeToForever={() => {
              setFinaleStep("seq1-universe");
              setFinaleMemoryIndex(0);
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
            memories={content.memories}
            memoryIndex={finaleMemoryIndex}
            onMemoryIndexChange={setFinaleMemoryIndex}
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
            certificatePhotoSrc={
              customisation?.certificatePhotoSrc ||
              content.memories[0]?.src ||
              ""
            }
            serverNowMs={customisation?.serverNowMs ?? 0}
            initialMidnightUnlocked={midnightUnlocked}
            initialMidnightMessage={
              customisation?.midnightSurpriseMessage ?? ""
            }
            initialMidnightPhotoSrc={
              customisation?.midnightSurprisePhotoSrc ?? ""
            }
            webglSupported={capabilities.webglSupported}
            reducedMotion={capabilities.prefersReducedMotion}
            onMidnightUnlockedChange={setMidnightUnlocked}
            onReplayStory={handleReplay}
            onViewMemories={() => {
              setSelectedMemoryId(null);
              setStage("memories-gallery");
            }}
            onSendAnotherLetter={() => {
              const fresh = submissionService.clearDraft();
              setSessionDraft(fresh);
              setSubmissionStatus(INITIAL_SUBMISSION_STATUS);
              setStage("her-reply");
            }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

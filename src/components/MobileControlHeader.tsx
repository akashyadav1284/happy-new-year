"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Compass,
  Sparkles,
  Smartphone,
  SlidersHorizontal,
  Disc3,
} from "lucide-react";
import type { ExperienceStage, PerformanceTier } from "@/types/universe";
import {
  MUSIC_BAR_COUNT,
  formatMusicTime,
  type MusicPlayerState,
} from "@/components/MusicController";

export interface ChapterNavTarget {
  id: ExperienceStage;
  label: string;
}

const CHAPTER_TARGETS: ChapterNavTarget[] = [
  { id: "unlock", label: "Unlock" },
  { id: "newyear", label: "2027" },
  { id: "hero", label: "Home" },
  { id: "memories-gallery", label: "Gallery" },
  { id: "love-letter", label: "Letter" },
  { id: "love-quiz", label: "Quiz" },
  { id: "gift-box", label: "Gift" },
  { id: "bucket-list", label: "Dreams" },
  { id: "our-forever", label: "Forever" },
];

export interface MobileControlHeaderProps {
  stage: ExperienceStage;
  stageBadge: string;
  isBrightWorld: boolean;
  music: MusicPlayerState;
  qualityMode: "auto" | PerformanceTier;
  effectiveTier: PerformanceTier;
  reducedMotionOverride: boolean;
  tiltEnabled: boolean;
  tiltSupported: boolean;
  onReplay: () => void;
  onNavigateStage: (stage: ExperienceStage) => void;
  onToggleTilt: () => void;
  onToggleReducedMotion: () => void;
  onChangeQuality: (mode: "auto" | PerformanceTier) => void;
}

/**
 * Reserved Flexbox top header bar + collapsible glass control menu.
 * Guarantees zero fixed-element overlap on headings, 3D scenes, or forms.
 */
export function MobileControlHeader({
  stage,
  stageBadge,
  isBrightWorld,
  music,
  qualityMode,
  effectiveTier,
  reducedMotionOverride,
  tiltEnabled,
  tiltSupported,
  onReplay,
  onNavigateStage,
  onToggleTilt,
  onToggleReducedMotion,
  onChangeQuality,
}: MobileControlHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  // Close drawer smoothly on Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const surfaceClass = isBrightWorld
    ? "bg-[#FFF8FB]/92 border-[#FFB7D5]/65 text-[#261327] shadow-[0_6px_24px_rgba(214,51,108,0.12)]"
    : "bg-[#261327]/88 border-[#FFB7D5]/35 text-[#FFF8FB] shadow-[0_8px_28px_rgba(0,0,0,0.45)]";

  const subTextClass = isBrightWorld ? "text-[#D6336C]" : "text-[#E8C5A0]";

  return (
    <>
      <header
        className="sticky top-0 z-40 w-full shrink-0 px-4 sm:px-6 pb-2"
        style={{
          paddingTop: "max(0.65rem, env(safe-area-inset-top))",
          paddingLeft: "max(1rem, env(safe-area-inset-left))",
          paddingRight: "max(1rem, env(safe-area-inset-right))",
        }}
      >
        <div className="mobile-portrait-shell flex items-center justify-between gap-2 min-h-[48px]">
          {/* Left: Non-overlapping Stage Badge */}
          <div
            className={`min-w-0 inline-flex items-center gap-1.5 rounded-full border backdrop-blur-md px-3.5 py-2 text-[11px] font-sans font-semibold tracking-wider uppercase ${surfaceClass}`}
          >
            <Sparkles className={`w-3.5 h-3.5 shrink-0 ${subTextClass}`} />
            <span className="truncate max-w-[165px] xs:max-w-[200px]">
              {stageBadge}
            </span>
          </div>

          {/* Right: Compact Audio Play/Pause + Collapsible Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            {music.canPlayAudio && (
              <button
                type="button"
                data-music-control="true"
                onClick={() => void music.togglePlay()}
                aria-label={
                  music.isPlaying
                    ? `Pause ${music.track.title}`
                    : `Play ${music.track.title}`
                }
                aria-pressed={music.isPlaying}
                className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-2 rounded-full border backdrop-blur-md px-2.5 cursor-pointer transition-transform active:scale-95 ${surfaceClass}`}
              >
                <span className="relative flex items-center justify-center w-7 h-7 rounded-full bg-[#261327] text-[#FFF8FB] border border-[#E8C5A0]/60 overflow-hidden shrink-0">
                  {music.hasCover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={music.track.coverArtSrc}
                      alt={music.track.title}
                      className={`w-full h-full object-cover ${
                        music.isPlaying ? "animate-[spin_6s_linear_infinite]" : ""
                      }`}
                    />
                  ) : (
                    <Disc3
                      className={`w-4 h-4 text-[#FFB7D5] ${
                        music.isPlaying ? "animate-[spin_6s_linear_infinite]" : ""
                      }`}
                    />
                  )}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                    {music.isPlaying ? (
                      <Pause className="w-3 h-3 text-white" />
                    ) : (
                      <Play className="w-3 h-3 text-white translate-x-[0.5px]" />
                    )}
                  </span>
                </span>
                <span className="hidden sm:inline text-xs font-medium max-w-[90px] truncate">
                  {music.isPlaying ? "Playing" : "Music"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close controls menu" : "Open controls menu"}
              className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border backdrop-blur-md cursor-pointer transition-transform active:scale-95 ${surfaceClass}`}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Collapsible Mobile Control Panel */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-50 bg-[#180a19]/65 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto"
            style={{
              paddingTop: "max(4.25rem, calc(env(safe-area-inset-top) + 3.75rem))",
              paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Universe Controls & Navigation"
          >
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[28px] bg-[#261327]/95 border border-[#FFB7D5]/45 p-5 text-[#FFF8FB] shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-sans uppercase tracking-[0.22em] text-[#E8C5A0] font-semibold">
                  Our Universe Controls
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-[#FFF8FB]/12 text-[#FFF8FB] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Music Player Controls */}
              {music.canPlayAudio && (
                <div
                  data-music-control="true"
                  className="rounded-2xl bg-[#FFF8FB]/10 border border-[#FFB7D5]/25 p-4 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-[#1a0a1b] border border-[#E8C5A0]/50 overflow-hidden flex items-center justify-center shrink-0">
                      {music.hasCover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={music.track.coverArtSrc}
                          alt={music.track.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Disc3 className="w-5 h-5 text-[#FFB7D5]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-base font-medium truncate">
                        {music.track.title}
                      </p>
                      <p className="text-xs text-[#FFE4EF]/70 truncate">
                        {music.track.artist}
                      </p>
                    </div>
                    <div className="flex items-end gap-[2px] h-4" aria-hidden="true">
                      {Array.from({ length: MUSIC_BAR_COUNT }).map((_, i) => (
                        <span
                          key={i}
                          ref={(el) => music.bindVisualizerBar(i, el)}
                          className="w-[2.5px] rounded-full bg-[#FF699E]"
                          style={{ height: "3px" }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <input
                      type="range"
                      min={0}
                      max={music.duration > 0 ? music.duration : 100}
                      step={0.5}
                      value={music.duration > 0 ? music.currentTime : 0}
                      disabled={music.duration <= 0}
                      onChange={(e) =>
                        music.handleSeek(Number.parseFloat(e.target.value))
                      }
                      aria-label="Seek music progress"
                      className="w-full h-2 accent-[#FF699E] cursor-pointer"
                    />
                    <div className="mt-1 flex justify-between text-[11px] text-[#FFE4EF]/65 tabular-nums">
                      <span>{formatMusicTime(music.currentTime)}</span>
                      <span>
                        {music.duration > 0
                          ? formatMusicTime(music.duration)
                          : "--:--"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => void music.togglePlay()}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#FF699E] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                    >
                      {music.isPlaying ? (
                        <>
                          <Pause className="w-4 h-4" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" />
                          <span>Play</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-2 flex-1 justify-end">
                      <button
                        type="button"
                        onClick={music.toggleMute}
                        aria-label={music.isMuted ? "Unmute music" : "Mute music"}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-[#FFF8FB]/10 cursor-pointer"
                      >
                        {music.isMuted || music.volume === 0 ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4 text-[#FFB7D5]" />
                        )}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={music.isMuted ? 0 : music.volume}
                        onChange={(e) =>
                          music.handleVolumeChange(Number.parseFloat(e.target.value))
                        }
                        aria-label="Music volume"
                        className="w-24 h-2 accent-[#FF699E] cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Chapter Quick Navigation */}
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#FFB7D5] font-semibold">
                  <Compass className="w-3.5 h-3.5" />
                  <span>Jump To Chapter</span>
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {CHAPTER_TARGETS.map((item) => {
                    const active = stage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onNavigateStage(item.id);
                          setMenuOpen(false);
                        }}
                        className={`min-h-[44px] rounded-2xl px-2 py-2 text-xs font-sans font-semibold border transition-colors cursor-pointer ${
                          active
                            ? "bg-gradient-to-r from-[#FF699E] to-[#D6336C] border-[#E8C5A0] text-white"
                            : "bg-[#FFF8FB]/8 border-[#FFB7D5]/25 text-[#FFE4EF] hover:bg-[#FFF8FB]/16"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Interaction & Performance Settings */}
              <div className="space-y-2.5 rounded-2xl bg-[#FFF8FB]/8 border border-[#FFB7D5]/20 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#E8C5A0] font-semibold">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Display &amp; Motion</span>
                </p>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#FFE4EF]">
                    Graphics Quality ({effectiveTier})
                  </span>
                  <div className="flex items-center gap-1">
                    {(["auto", "balanced", "minimal"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onChangeQuality(mode)}
                        className={`min-h-[36px] rounded-full px-2.5 text-[11px] font-semibold capitalize cursor-pointer border ${
                          qualityMode === mode
                            ? "bg-[#FF699E] border-[#E8C5A0] text-white"
                            : "bg-[#FFF8FB]/10 border-transparent text-[#FFE4EF]/80"
                        }`}
                      >
                        {mode === "minimal" ? "Lite" : mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#FFE4EF]">
                    Reduced Motion
                  </span>
                  <button
                    type="button"
                    onClick={onToggleReducedMotion}
                    aria-pressed={reducedMotionOverride}
                    className={`min-h-[40px] rounded-full px-3.5 text-xs font-semibold cursor-pointer border ${
                      reducedMotionOverride
                        ? "bg-[#D6336C] border-[#E8C5A0] text-white"
                        : "bg-[#FFF8FB]/10 border-[#FFB7D5]/30 text-[#FFE4EF]"
                    }`}
                  >
                    {reducedMotionOverride ? "On (Gentle)" : "Off"}
                  </button>
                </div>

                {tiltSupported && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#FFE4EF]">
                      <Smartphone className="w-3.5 h-3.5 text-[#FFB7D5]" />
                      <span>Phone Tilt Motion</span>
                    </span>
                    <button
                      type="button"
                      onClick={onToggleTilt}
                      aria-pressed={tiltEnabled}
                      className={`min-h-[40px] rounded-full px-3.5 text-xs font-semibold cursor-pointer border ${
                        tiltEnabled
                          ? "bg-[#D6336C] border-[#E8C5A0] text-white"
                          : "bg-[#FFF8FB]/10 border-[#FFB7D5]/30 text-[#FFE4EF]"
                      }`}
                    >
                      {tiltEnabled ? "Enabled" : "Enable"}
                    </button>
                  </div>
                )}
              </div>

              {/* Replay Action */}
              <button
                type="button"
                onClick={() => {
                  onReplay();
                  setMenuOpen(false);
                }}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#FFF8FB]/14 border border-[#FFB7D5]/40 text-xs font-sans font-semibold text-[#FFF8FB] hover:bg-[#D6336C] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#FFB7D5]" />
                <span>Replay From Beginning</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

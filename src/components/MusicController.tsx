"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  Disc3,
} from "lucide-react";
import type { MusicTrackContent } from "@/types/content";

const VOLUME_STORAGE_KEY = "our_universe_music_volume";
const MUTE_STORAGE_KEY = "our_universe_music_muted";
const BAR_COUNT = 12;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export interface MusicControllerProps {
  track: MusicTrackContent;
  /** Checked server-side so missing files never trigger 404 console errors */
  hasCustomAudioFile: boolean;
  hasCoverArt: boolean;
  isBrightWorld: boolean;
  onReplay: () => void;
  showReplay: boolean;
  /** Shared mute state exposed for optional page-turn SFX */
  onMuteChange?: (muted: boolean) => void;
  /** Admin toggle to enable or disable background music */
  enabled?: boolean;
  /** Admin toggle to loop background music */
  loop?: boolean;
}

export function MusicController({
  track,
  hasCustomAudioFile,
  hasCoverArt,
  isBrightWorld,
  onReplay,
  showReplay,
  onMuteChange,
  enabled = true,
  loop = true,
}: MusicControllerProps) {
  const canPlayAudio =
    enabled &&
    Boolean(
      hasCustomAudioFile || (track.audioSrc && track.audioSrc.startsWith("/api/media/"))
    );
  const hasCover =
    hasCoverArt || Boolean(track.coverArtSrc && track.coverArtSrc.startsWith("/api/media/"));
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [volume, setVolume] = useState<number>(track.defaultVolume);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bars, setBars] = useState<number[]>(() =>
    Array.from({ length: BAR_COUNT }, () => 0.2)
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(isMuted);

  useEffect(() => {
    volumeRef.current = volume;
    mutedRef.current = isMuted;
    onMuteChange?.(isMuted);
  }, [isMuted, onMuteChange, volume]);

  // Restore saved volume & mute preferences after mount
  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      try {
        const savedVol = window.localStorage.getItem(VOLUME_STORAGE_KEY);
        if (savedVol !== null) {
          const parsed = Number.parseFloat(savedVol);
          if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
            setVolume(parsed);
          }
        }
        const savedMute = window.localStorage.getItem(MUTE_STORAGE_KEY);
        if (savedMute !== null) {
          setIsMuted(savedMute === "true");
        }
      } catch {
        // Ignore storage restrictions
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Initialise HTML5 <audio> ONLY when user-supplied file exists and music is enabled
  useEffect(() => {
    if (!canPlayAudio || typeof Audio === "undefined") {
      const raf = requestAnimationFrame(() => {
        setIsPlaying(false);
        setDuration(0);
        setCurrentTime(0);
      });
      return () => cancelAnimationFrame(raf);
    }

    const audio = new Audio(track.audioSrc);
    audio.loop = loop;
    audio.preload = "metadata";
    audio.volume = 0;

    const handleLoadedMetadata = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };
    const handleEnded = () => {
      setIsPlaying(false);
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audioRef.current = audio;

    return () => {
      if (fadeRafRef.current !== null) {
        cancelAnimationFrame(fadeRafRef.current);
      }
      audio.pause();
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audioRef.current = null;
      analyserRef.current = null;
    };
  }, [canPlayAudio, loop, track.audioSrc]);

  const fadeAudioTo = useCallback(
    (targetVolume: number, durationMs: number, onComplete?: () => void) => {
      const audio = audioRef.current;
      if (!audio) {
        onComplete?.();
        return;
      }

      if (fadeRafRef.current !== null) {
        cancelAnimationFrame(fadeRafRef.current);
      }

      const startVolume = audio.volume;
      const startTime = performance.now();

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = t * t * (3 - 2 * t);
        audio.volume = Math.max(
          0,
          Math.min(1, startVolume + (targetVolume - startVolume) * eased)
        );
        if (t < 1) {
          fadeRafRef.current = requestAnimationFrame(step);
        } else {
          fadeRafRef.current = null;
          onComplete?.();
        }
      };

      fadeRafRef.current = requestAnimationFrame(step);
    },
    []
  );

  // Connect Web Audio AnalyserNode (purely passive FFT visualisation of user's track)
  const ensureAnalyser = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || analyserRef.current || typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.8;

      source.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
    } catch {
      // Visualiser smoothly falls back to CSS bar animation if MediaElementSource cannot attach
    }
  }, []);

  // Audio visualiser animation loop while playing
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const freqData = new Uint8Array(32);

    const tick = (now: number) => {
      if (analyserRef.current && canPlayAudio) {
        analyserRef.current.getByteFrequencyData(freqData);
        const nextBars = Array.from({ length: BAR_COUNT }, (_, idx) => {
          const val = freqData[idx + 1] ?? 0;
          return Math.max(0.18, Math.min(1, val / 210));
        });
        setBars(nextBars);
      } else {
        const t = now * 0.004;
        setBars(
          Array.from({ length: BAR_COUNT }, (_, idx) =>
            Math.max(0.2, 0.35 + 0.35 * Math.abs(Math.sin(t + idx * 0.55)))
          )
        );
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [canPlayAudio, isPlaying]);

  const togglePlay = async () => {
    if (!canPlayAudio) {
      // Expand to clearly explain where to place the custom audio file without generating music
      setIsExpanded(true);
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      fadeAudioTo(0, 420, () => {
        audio.pause();
      });
      setIsPlaying(false);
      return;
    }

    ensureAnalyser();
    if (audioCtxRef.current?.state === "suspended") {
      await audioCtxRef.current.resume().catch(() => {});
    }

    try {
      audio.volume = 0;
      await audio.play();
      const target = mutedRef.current ? 0 : volumeRef.current;
      fadeAudioTo(target, 700);
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setVolume(clamped);
    if (clamped > 0 && isMuted) {
      setIsMuted(false);
      try {
        window.localStorage.setItem(MUTE_STORAGE_KEY, "false");
      } catch {
        // Ignore
      }
    }
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore
    }
    if (audioRef.current && isPlaying) {
      audioRef.current.volume = clamped;
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, String(nextMuted));
    } catch {
      // Ignore
    }
    if (audioRef.current && isPlaying) {
      fadeAudioTo(nextMuted ? 0 : volume, 260);
    }
  };

  const handleSeek = (nextTime: number) => {
    if (!audioRef.current || !Number.isFinite(duration) || duration <= 0) return;
    audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const pillStyle = isBrightWorld
    ? "liquid-glass-light text-[#261327]"
    : "liquid-glass-pill text-[#FFF8FB]";

  const accentMutedText = isBrightWorld ? "text-[#261327]/65" : "text-[#FFE4EF]/70";
  const progressPct =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className="fixed top-4 right-4 sm:top-6 sm:right-6 z-40 flex flex-col items-end gap-2 max-w-[calc(100vw-2rem)]"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingRight: "env(safe-area-inset-right)",
      }}
    >
      {/* Compact Floating Pill Row */}
      <div className="flex items-center gap-2">
        {showReplay && (
          <button
            type="button"
            onClick={onReplay}
            aria-label="Replay experience from the beginning"
            title="Replay experience"
            className={`${pillStyle} inline-flex items-center justify-center gap-1.5 rounded-full min-h-[44px] min-w-[44px] px-3.5 py-2 text-xs font-sans font-medium hover:scale-[1.03] active:scale-95 transition-all cursor-pointer`}
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden md:inline">Replay</span>
          </button>
        )}

        {canPlayAudio && (
          <div
            className={`${pillStyle} inline-flex items-center gap-2 rounded-full min-h-[44px] pl-2 pr-3 py-1.5 transition-all`}
          >
            {/* Rotating miniature vinyl record */}
            <button
              type="button"
              onClick={togglePlay}
              aria-label={
                isPlaying
                  ? `Pause ${track.title}`
                  : `Play ${track.title}`
              }
              aria-pressed={isPlaying}
              className="relative flex items-center justify-center w-8 h-8 rounded-full bg-[#261327] text-[#FFF8FB] shrink-0 cursor-pointer hover:scale-105 active:scale-95 transition-transform overflow-hidden border border-[#E8C5A0]/50"
            >
              {hasCover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={track.coverArtSrc}
                  alt={track.title}
                  className={`w-full h-full object-cover ${
                    isPlaying ? "animate-[spin_6s_linear_infinite]" : ""
                  }`}
                />
              ) : (
                <Disc3
                  className={`w-4 h-4 text-[#FFB7D5] ${
                    isPlaying ? "animate-[spin_5s_linear_infinite]" : ""
                  }`}
                />
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                {isPlaying ? (
                  <Pause className="w-3 h-3 text-[#FFF8FB]" />
                ) : (
                  <Play className="w-3 h-3 text-[#FFF8FB] translate-x-[0.5px]" />
                )}
              </span>
            </button>

            {/* Song title + mini visualiser */}
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="flex items-center gap-2 text-left cursor-pointer min-w-0"
              aria-expanded={isExpanded}
              aria-label={isExpanded ? "Minimise music player" : "Expand music player"}
            >
              <div className="hidden sm:flex flex-col leading-tight max-w-[148px]">
                <span className="text-[11px] font-sans font-semibold truncate">
                  {track.title}
                </span>
                <span className={`text-[9px] truncate ${accentMutedText}`}>
                  {canPlayAudio
                    ? isPlaying
                      ? "Playing"
                      : "Paused"
                    : "Tap for song setup"}
                </span>
              </div>

              {isPlaying && (
                <div className="flex items-end gap-[2px] h-3" aria-hidden="true">
                  {bars.slice(0, 4).map((val, idx) => (
                    <span
                      key={idx}
                      className="w-[2px] rounded-full bg-[#FF699E] transition-all duration-75"
                      style={{ height: `${Math.round(val * 12)}px` }}
                    />
                  ))}
                </div>
              )}

              {isExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 opacity-75 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 opacity-75 shrink-0" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* Expanded Floating Glass Music Player */}
      <AnimatePresence>
        {canPlayAudio && isExpanded && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className={`${
              isBrightWorld ? "liquid-glass-light text-[#261327]" : "liquid-glass text-[#FFF8FB]"
            } w-[290px] sm:w-[320px] rounded-3xl p-4 shadow-2xl`}
            role="region"
            aria-label="Romantic Music Player"
          >
            <div className="flex items-center gap-3.5">
              {/* Vinyl + Cover Artwork */}
              <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                <div
                  className={`w-14 h-14 rounded-full bg-gradient-to-br from-[#261327] via-[#4a1c42] to-[#1a0a1b] border border-[#E8C5A0]/50 shadow-lg flex items-center justify-center overflow-hidden ${
                    isPlaying ? "animate-[spin_6s_linear_infinite]" : ""
                  }`}
                >
                  {hasCover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={track.coverArtSrc}
                      alt={track.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#FFB7D5] to-[#D6336C] border-2 border-[#FFF8FB]/70 flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#261327]" />
                    </div>
                  )}
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-serif text-sm font-semibold truncate">
                  {track.title}
                </p>
                <p className={`text-[11px] font-sans truncate ${accentMutedText}`}>
                  {track.artist}
                </p>
                {/* Animated audio visualiser */}
                <div className="mt-2 flex items-end gap-[3px] h-4" aria-hidden="true">
                  {bars.map((val, idx) => (
                    <span
                      key={idx}
                      className="flex-1 rounded-full transition-all duration-75"
                      style={{
                        height: `${isPlaying ? Math.max(3, Math.round(val * 16)) : 3}px`,
                        background:
                          idx % 3 === 0 ? "#E8C5A0" : "#FF699E",
                        opacity: isPlaying ? 0.9 : 0.35,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Seekable Progress Bar */}
            <div className="mt-3.5">
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 100}
                step={0.5}
                value={duration > 0 ? currentTime : 0}
                disabled={!canPlayAudio || duration <= 0}
                onChange={(e) => handleSeek(Number.parseFloat(e.target.value))}
                aria-label="Seek music progress"
                className="w-full h-1.5 accent-[#FF699E] cursor-pointer disabled:opacity-45"
                style={{
                  background: `linear-gradient(to right, #FF699E ${progressPct}%, rgba(255,183,213,0.28) ${progressPct}%)`,
                }}
              />
              <div className={`mt-1 flex justify-between text-[10px] tabular-nums ${accentMutedText}`}>
                <span>{formatTime(currentTime)}</span>
                <span>{duration > 0 ? formatTime(duration) : "--:--"}</span>
              </div>
            </div>

            {/* Playback + Volume Controls */}
            <div className="mt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FF699E] text-[#FFF8FB] px-3.5 py-1.5 text-xs font-sans font-semibold shadow-md hover:bg-[#D6336C] active:scale-95 transition-all cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2 flex-1 justify-end">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? "Unmute music" : "Mute music"}
                  className="p-1.5 rounded-full hover:bg-white/15 transition-colors cursor-pointer"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 opacity-75" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#FF699E]" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number.parseFloat(e.target.value))}
                  aria-label="Music volume"
                  className="w-20 h-1.5 accent-[#FF699E] cursor-pointer"
                />
              </div>
            </div>

            {!canPlayAudio && (
              <p className={`mt-2.5 text-[10px] leading-snug ${accentMutedText}`}>
                Add your MP3/WAV song to{" "}
                <code className="font-mono">assets/music/</code> and select it in{" "}
                <code className="font-mono">/admin</code> to enable playback.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

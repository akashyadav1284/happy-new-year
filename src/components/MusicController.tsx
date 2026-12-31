"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MusicTrackContent } from "@/types/content";

const VOLUME_STORAGE_KEY = "our_universe_music_volume";
const MUTE_STORAGE_KEY = "our_universe_music_muted";
const MAX_PLAY_COUNT = 2;
export const MUSIC_BAR_COUNT = 8;

export function formatMusicTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export interface UseMusicPlayerOptions {
  track: MusicTrackContent;
  hasCustomAudioFile: boolean;
  hasCoverArt: boolean;
  enabled?: boolean;
  loop?: boolean;
  onMuteChange?: (muted: boolean) => void;
}

export interface MusicPlayerState {
  canPlayAudio: boolean;
  hasCover: boolean;
  track: MusicTrackContent;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  currentTime: number;
  duration: number;
  progressPct: number;
  togglePlay: () => Promise<void>;
  handleVolumeChange: (nextVol: number) => void;
  toggleMute: () => void;
  handleSeek: (nextTime: number) => void;
  bindVisualizerBar: (index: number, el: HTMLSpanElement | null) => void;
}

/**
 * Headless persistent music player hook.
 * Equalizer bars are animated directly via DOM refs so audio playback
 * triggers zero 60Hz React component re-renders on mobile devices.
 */
export function useMusicPlayer({
  track,
  hasCustomAudioFile,
  hasCoverArt,
  enabled = true,
  loop = true,
  onMuteChange,
}: UseMusicPlayerOptions): MusicPlayerState {
  const canPlayAudio =
    enabled &&
    Boolean(
      hasCustomAudioFile || (track.audioSrc && track.audioSrc.startsWith("/api/media/"))
    );
  const hasCover =
    hasCoverArt || Boolean(track.coverArtSrc && track.coverArtSrc.startsWith("/api/media/"));

  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState<number>(track.defaultVolume);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const barElsRef = useRef<Array<HTMLSpanElement | null>>([]);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(isMuted);
  const playCountRef = useRef(0);
  const autoStartAttemptedRef = useRef(false);
  const userPausedRef = useRef(false);
  const isPlayingRef = useRef(false);

  const bindVisualizerBar = useCallback((index: number, el: HTMLSpanElement | null) => {
    barElsRef.current[index] = el;
  }, []);

  useEffect(() => {
    volumeRef.current = volume;
    mutedRef.current = isMuted;
    onMuteChange?.(isMuted);
  }, [isMuted, onMuteChange, volume]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Restore persisted volume & mute state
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

  // Initialise HTML5 audio cleanly when local track exists; plays up to MAX_PLAY_COUNT (2) times then closes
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
    // Keep native loop off so we explicitly count 2 full plays before closing
    audio.loop = false;
    audio.preload = "auto";
    audio.volume = 0;
    playCountRef.current = 0;
    autoStartAttemptedRef.current = false;
    userPausedRef.current = false;

    let lastUiSec = -1;
    let disposed = false;

    const handleLoadedMetadata = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    const handleTimeUpdate = () => {
      const sec = Math.floor(audio.currentTime || 0);
      if (sec !== lastUiSec) {
        lastUiSec = sec;
        setCurrentTime(audio.currentTime || 0);
      }
    };
    const handleEnded = () => {
      if (disposed) return;
      if (playCountRef.current < MAX_PLAY_COUNT) {
        playCountRef.current += 1;
        audio.currentTime = 0;
        audio.volume = mutedRef.current ? 0 : volumeRef.current;
        void audio.play().catch(() => {
          setIsPlaying(false);
        });
        return;
      }
      // Completed 2 full plays -> close/stop playback cleanly
      if (fadeRafRef.current !== null) {
        cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = null;
      }
      audio.pause();
      audio.currentTime = 0;
      setCurrentTime(0);
      setIsPlaying(false);
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audioRef.current = audio;

    const startAutoPlay = () => {
      if (disposed || autoStartAttemptedRef.current || userPausedRef.current) return;
      if (isPlayingRef.current) {
        autoStartAttemptedRef.current = true;
        return;
      }
      playCountRef.current = 1;
      audio.currentTime = 0;
      audio.volume = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            if (disposed) return;
            autoStartAttemptedRef.current = true;
            setIsPlaying(true);
            fadeAudioTo(mutedRef.current ? 0 : volumeRef.current, 600);
          })
          .catch(() => {
            // Browser blocked unmuted autoplay before first user gesture; keep listener armed
            playCountRef.current = 0;
          });
      }
    };

    // Attempt immediate autoplay on interface entry
    startAutoPlay();

    // Fallback for iOS Safari / Android Chrome strict autoplay: trigger immediately on first user interaction inside the interface
    const onFirstGesture = (ev: Event) => {
      if (disposed || autoStartAttemptedRef.current || userPausedRef.current) return;
      const target = ev.target as HTMLElement | null;
      if (target && target.closest?.("[data-music-control='true']")) return;
      startAutoPlay();
    };

    window.addEventListener("pointerdown", onFirstGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener("keydown", onFirstGesture, {
      capture: true,
      passive: true,
    });

    return () => {
      disposed = true;
      window.removeEventListener("pointerdown", onFirstGesture, {
        capture: true,
      });
      window.removeEventListener("keydown", onFirstGesture, {
        capture: true,
      });
      if (fadeRafRef.current !== null) {
        cancelAnimationFrame(fadeRafRef.current);
      }
      audio.pause();
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audioRef.current = null;
      analyserRef.current = null;
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [canPlayAudio, fadeAudioTo, loop, track.audioSrc]);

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
      analyser.fftSize = 32;
      analyser.smoothingTimeConstant = 0.8;

      source.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
    } catch {
      // Fallback to CSS pulse via DOM refs
    }
  }, []);

  // Direct DOM equalizer updates (~15 FPS throttle) to keep mobile CPU free
  useEffect(() => {
    if (!isPlaying) {
      barElsRef.current.forEach((el) => {
        if (el) el.style.height = "3px";
      });
      return;
    }

    let rafId = 0;
    let lastDraw = 0;
    const freqData = new Uint8Array(16);

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden || now - lastDraw < 65) return;
      lastDraw = now;

      if (analyserRef.current && canPlayAudio) {
        analyserRef.current.getByteFrequencyData(freqData);
        for (let i = 0; i < MUSIC_BAR_COUNT; i++) {
          const el = barElsRef.current[i];
          if (!el) continue;
          const val = freqData[i + 1] ?? 0;
          const h = Math.max(3, Math.round(Math.min(1, val / 210) * 16));
          el.style.height = `${h}px`;
        }
      } else {
        const t = now * 0.004;
        for (let i = 0; i < MUSIC_BAR_COUNT; i++) {
          const el = barElsRef.current[i];
          if (!el) continue;
          const h = Math.round((0.35 + 0.55 * Math.abs(Math.sin(t + i * 0.6))) * 16);
          el.style.height = `${Math.max(3, h)}px`;
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [canPlayAudio, isPlaying]);

  const togglePlay = useCallback(async () => {
    if (!canPlayAudio) return;
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      userPausedRef.current = true;
      fadeAudioTo(0, 350, () => {
        audio.pause();
      });
      setIsPlaying(false);
      return;
    }

    userPausedRef.current = false;
    autoStartAttemptedRef.current = true;
    if (playCountRef.current === 0 || playCountRef.current >= MAX_PLAY_COUNT) {
      playCountRef.current = 1;
      audio.currentTime = 0;
    }

    try {
      audio.volume = 0;
      await audio.play();
      ensureAnalyser();
      if (audioCtxRef.current?.state === "suspended") {
        void audioCtxRef.current.resume().catch(() => {});
      }
      const target = mutedRef.current ? 0 : volumeRef.current;
      fadeAudioTo(target, 600);
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, [canPlayAudio, ensureAnalyser, fadeAudioTo, isPlaying]);

  const handleVolumeChange = useCallback(
    (nextVol: number) => {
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
    },
    [isMuted, isPlaying]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, String(nextMuted));
    } catch {
      // Ignore
    }
    if (audioRef.current && isPlaying) {
      fadeAudioTo(nextMuted ? 0 : volume, 250);
    }
  }, [fadeAudioTo, isMuted, isPlaying, volume]);

  const handleSeek = useCallback(
    (nextTime: number) => {
      if (!audioRef.current || !Number.isFinite(duration) || duration <= 0) return;
      audioRef.current.currentTime = nextTime;
      setCurrentTime(nextTime);
    },
    [duration]
  );

  const progressPct =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return {
    canPlayAudio,
    hasCover,
    track,
    isPlaying,
    volume,
    isMuted,
    currentTime,
    duration,
    progressPct,
    togglePlay,
    handleVolumeChange,
    toggleMute,
    handleSeek,
    bindVisualizerBar,
  };
}

/**
 * Legacy-compatible export preserved for any external imports.
 */
export function MusicController() {
  return null;
}

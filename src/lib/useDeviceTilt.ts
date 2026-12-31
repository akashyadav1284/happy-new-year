"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerOffset } from "@/types/universe";

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<"granted" | "denied">;
}

/**
 * Subtle gyroscope-based phone tilt depth parallax.
 * Only activates when `enabled` is true; throttled cleanly to prevent 60Hz React re-renders.
 */
export function useDeviceTilt(enabled: boolean) {
  const [tilt, setTilt] = useState<PointerOffset>({ x: 0, y: 0 });
  const [isSupported, setIsSupported] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const lastEmitRef = useRef({ time: 0, x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const supported = typeof window.DeviceOrientationEvent !== "undefined";
    const rafId = requestAnimationFrame(() => {
      setIsSupported(supported);
    });
    if (!enabled || !supported) {
      return () => cancelAnimationFrame(rafId);
    }

    const ctor =
      window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    const requiresPrompt = typeof ctor.requestPermission === "function";
    if (requiresPrompt && !permissionGranted) {
      return () => cancelAnimationFrame(rafId);
    }

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      const now = performance.now();
      if (now - lastEmitRef.current.time < 55) return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 28));
      const ny = Math.max(-1, Math.min(1, (e.beta - 38) / 28));
      if (
        Math.abs(nx - lastEmitRef.current.x) < 0.035 &&
        Math.abs(ny - lastEmitRef.current.y) < 0.035
      ) {
        return;
      }
      lastEmitRef.current = { time: now, x: nx, y: ny };
      setTilt({ x: nx, y: ny });
    };

    window.addEventListener("deviceorientation", handleOrientation, {
      passive: true,
    });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("deviceorientation", handleOrientation);
    };
  }, [enabled, permissionGranted]);

  const requestTiltPermission = useCallback(async () => {
    if (typeof window === "undefined") return false;
    const ctor =
      window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    if (typeof ctor?.requestPermission !== "function") {
      setPermissionGranted(true);
      return true;
    }
    try {
      const res = await ctor.requestPermission();
      const granted = res === "granted";
      setPermissionGranted(granted);
      return granted;
    } catch {
      return false;
    }
  }, []);

  const resetTilt = useCallback(() => {
    lastEmitRef.current = { time: 0, x: 0, y: 0 };
    setTilt({ x: 0, y: 0 });
  }, []);

  return {
    tilt: enabled ? tilt : { x: 0, y: 0 },
    isSupported,
    permissionGranted,
    requestTiltPermission,
    resetTilt,
  };
}

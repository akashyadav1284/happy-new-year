"use client";

import { useCallback, useEffect, useState } from "react";
import type { PointerOffset } from "@/types/universe";

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<"granted" | "denied">;
}

/**
 * Subtle gyroscope-based phone tilt depth parallax.
 * Only requests iOS 13+ motion permission upon optional explicit user action.
 */
export function useDeviceTilt(enabled: boolean) {
  const [tilt, setTilt] = useState<PointerOffset>({ x: 0, y: 0 });
  const [needsPermission, setNeedsPermission] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    if (typeof window.DeviceOrientationEvent === "undefined") return;

    const ctor =
      window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    const requiresPrompt = typeof ctor.requestPermission === "function";

    const rafId = requestAnimationFrame(() => {
      if (requiresPrompt && !permissionGranted) {
        setNeedsPermission(true);
      } else {
        setNeedsPermission(false);
      }
    });

    if (requiresPrompt && !permissionGranted) {
      return () => cancelAnimationFrame(rafId);
    }

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 28));
      const ny = Math.max(-1, Math.min(1, (e.beta - 38) / 28));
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
      setNeedsPermission(false);
      return true;
    }
    try {
      const res = await ctor.requestPermission();
      const granted = res === "granted";
      setPermissionGranted(granted);
      setNeedsPermission(false);
      return granted;
    } catch {
      setNeedsPermission(false);
      return false;
    }
  }, []);

  return { tilt, needsPermission, permissionGranted, requestTiltPermission };
}

import type { DeviceCapabilities, PerformanceTier } from "@/types/universe";

export function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function getDefaultDeviceCapabilities(): DeviceCapabilities {
  return {
    webglSupported: true,
    prefersReducedMotion: false,
    isTouchDevice: false,
    isMobileViewport: false,
    tier: "balanced",
    dpr: [1, 1.5],
    particleCount: 380,
    petalCount: 12,
    fireworkDensity: 0.72,
  };
}

export function getDeviceCapabilities(): DeviceCapabilities {
  if (typeof window === "undefined") {
    return getDefaultDeviceCapabilities();
  }

  const webglSupported = detectWebGLSupport();
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const isTouchDevice =
    "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const isMobileViewport = window.innerWidth < 768;

  const cores = navigator.hardwareConcurrency ?? 4;
  const memory =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const conn = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  const slowNetwork =
    Boolean(conn?.saveData) ||
    conn?.effectiveType === "2g" ||
    conn?.effectiveType === "slow-2g";

  let tier: PerformanceTier = "high";
  if (
    prefersReducedMotion ||
    !webglSupported ||
    cores <= 2 ||
    memory <= 2 ||
    slowNetwork
  ) {
    tier = "minimal";
  } else if (isMobileViewport || cores <= 4 || memory <= 4) {
    // Always start mobile viewports in balanced mode for smooth battery & 60fps headroom
    tier = "balanced";
  }

  const dpr: [number, number] =
    tier === "high"
      ? [1, isMobileViewport ? 1.5 : 1.75]
      : tier === "balanced"
      ? [1, 1.35]
      : [1, 1];

  const particleCount =
    tier === "high"
      ? isMobileViewport
        ? 260
        : 520
      : tier === "balanced"
      ? 180
      : 72;

  const petalCount =
    prefersReducedMotion ? 0 : tier === "high" ? 10 : tier === "balanced" ? 6 : 0;

  const fireworkDensity = tier === "high" ? 0.9 : tier === "balanced" ? 0.6 : 0.38;

  return {
    webglSupported,
    prefersReducedMotion,
    isTouchDevice,
    isMobileViewport,
    tier,
    dpr,
    particleCount,
    petalCount,
    fireworkDensity,
  };
}

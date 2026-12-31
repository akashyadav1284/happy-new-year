"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

interface TapHeart {
  id: number;
  x: number;
  y: number;
  size: number;
  driftX: number;
}

interface TapRipple {
  id: number;
  x: number;
  y: number;
}

interface TapBurstParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
}

interface CursorSparkle {
  id: number;
  x: number;
  y: number;
  size: number;
}

export interface RomanticMicroInteractionsProps {
  enabled: boolean;
  reducedMotion: boolean;
  isTouchDevice: boolean;
}

const BURST_COLORS = ["#FFB7D5", "#FF699E", "#E8C5A0", "#FFF8FB"];

/**
 * Mobile Romantic Interaction System + Desktop Sparkles:
 * - Expanding transparent heart ripple on tap
 * - Lightweight pink & gold particle burst on tap
 * - Tiny floating hearts that fade naturally
 * - Never interferes with inputs, scrolling, links, or interactive controls
 */
export function RomanticMicroInteractions({
  enabled,
  reducedMotion,
  isTouchDevice,
}: RomanticMicroInteractionsProps) {
  const [tapHearts, setTapHearts] = useState<TapHeart[]>([]);
  const [ripples, setRipples] = useState<TapRipple[]>([]);
  const [particles, setParticles] = useState<TapBurstParticle[]>([]);
  const [sparkles, setSparkles] = useState<CursorSparkle[]>([]);
  const [shootingStarKey, setShootingStarKey] = useState(0);

  const nextIdRef = useRef(1);
  const lastSparkleTimeRef = useRef(0);
  const downPointRef = useRef<{ x: number; y: number } | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    if (!enabled || reducedMotion) return;

    const handlePointerDown = (e: PointerEvent) => {
      downPointRef.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const start = downPointRef.current;
      downPointRef.current = null;
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 14) {
        return;
      }

      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          "button, a, input, textarea, select, label, [role='button'], [contenteditable='true']"
        )
      ) {
        return;
      }

      const baseId = nextIdRef.current;
      nextIdRef.current += 8;

      const newHearts: TapHeart[] = [
        {
          id: baseId,
          x: e.clientX,
          y: e.clientY,
          size: 14,
          driftX: -12,
        },
      ];

      const newRipple: TapRipple = {
        id: baseId + 2,
        x: e.clientX,
        y: e.clientY,
      };

      const newParticles: TapBurstParticle[] = Array.from({ length: 3 }, (_, i) => {
        const angle = (i / 3) * Math.PI * 2 + 0.35;
        return {
          id: baseId + 3 + i,
          x: e.clientX,
          y: e.clientY,
          dx: Math.cos(angle) * 24,
          dy: Math.sin(angle) * 24,
          color: BURST_COLORS[i % BURST_COLORS.length],
        };
      });

      setTapHearts((prev) => [...prev.slice(-4), ...newHearts]);
      setRipples((prev) => [...prev.slice(-2), newRipple]);
      setParticles((prev) => [...prev.slice(-6), ...newParticles]);

      const tid = window.setTimeout(() => {
        setTapHearts((prev) => prev.filter((h) => h.id !== baseId));
        setRipples((prev) => prev.filter((r) => r.id !== newRipple.id));
        setParticles((prev) =>
          prev.filter((p) => p.id < baseId + 3 || p.id > baseId + 5)
        );
      }, 850);
      timersRef.current.push(tid);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isTouchDevice || e.pointerType === "touch") return;
      const now = performance.now();
      if (now - lastSparkleTimeRef.current < 85) return;
      lastSparkleTimeRef.current = now;

      const id = nextIdRef.current++;
      const sparkle: CursorSparkle = {
        id,
        x: e.clientX + (Math.random() - 0.5) * 14,
        y: e.clientY + (Math.random() - 0.5) * 14,
        size: 5 + Math.random() * 4,
      };
      setSparkles((prev) => [...prev.slice(-6), sparkle]);
      const tid = window.setTimeout(() => {
        setSparkles((prev) => prev.filter((s) => s.id !== id));
      }, 650);
      timersRef.current.push(tid);
    };

    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [enabled, isTouchDevice, reducedMotion]);

  // Occasional shooting star
  useEffect(() => {
    if (!enabled || reducedMotion) return;
    const interval = window.setInterval(() => {
      setShootingStarKey((k) => k + 1);
    }, 9000);
    return () => window.clearInterval(interval);
  }, [enabled, reducedMotion]);

  if (!enabled || reducedMotion) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      aria-hidden="true"
    >
      {/* Occasional shooting star */}
      {shootingStarKey > 0 && (
        <div
          key={shootingStarKey}
          className="absolute top-[14%] left-[12%] h-[1.5px] w-24 sm:w-28 rounded-full bg-gradient-to-r from-transparent via-[#E8C5A0] to-[#FFF8FB] opacity-0"
          style={{
            animation: "shootingStar 1.4s ease-out forwards",
            transform: "rotate(24deg)",
          }}
        />
      )}

      {/* Expanding transparent heart ripples on tap */}
      {ripples.map((r) => (
        <span
          key={r.id}
          className="fixed rounded-full border border-[#FF699E]/55"
          style={{
            left: r.x - 18,
            top: r.y - 18,
            width: 36,
            height: 36,
            animation: "rippleExpand 0.72s ease-out forwards",
          }}
        />
      ))}

      {/* Small pink particle burst on tap */}
      {particles.map((p) => (
        <span
          key={p.id}
          className="fixed rounded-full"
          style={
            {
              left: p.x - 2.5,
              top: p.y - 2.5,
              width: 5,
              height: 5,
              backgroundColor: p.color,
              transform: `translate3d(${p.dx}px, ${p.dy}px, 0) scale(0)`,
              animation: "sparkleFade 0.6s ease-out forwards",
            } as React.CSSProperties
          }
        />
      ))}

      {/* Golden cursor sparkles on non-touch screens */}
      {sparkles.map((s) => (
        <span
          key={s.id}
          className="fixed rounded-full bg-[#E8C5A0] shadow-[0_0_8px_rgba(232,197,160,0.85)]"
          style={{
            left: s.x,
            top: s.y,
            width: s.size,
            height: s.size,
            animation: "sparkleFade 0.65s ease-out forwards",
          }}
        />
      ))}

      {/* Tiny hearts floating up on tap */}
      {tapHearts.map((h) => (
        <svg
          key={h.id}
          viewBox="0 0 24 24"
          className="fixed"
          style={
            {
              left: h.x - h.size / 2,
              top: h.y - h.size / 2,
              width: h.size,
              height: h.size,
              "--heart-dx": `${h.driftX}px`,
              animation: "tapHeartFloat 0.9s ease-out forwards",
            } as React.CSSProperties
          }
        >
          <path
            d="M12 21s-7-4.5-9.5-9C.6 8.3 2.5 4.5 6.3 4.5c2.1 0 3.7 1.1 4.7 2.6 1-1.5 2.6-2.6 4.7-2.6 3.8 0 5.7 3.8 3.8 7.5C19 16.5 12 21 12 21z"
            fill="#FF699E"
            fillOpacity="0.82"
          />
        </svg>
      ))}
    </div>
  );
}

export interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
  children: React.ReactNode;
}

/**
 * Touch-friendly button wrapper that stays completely static on touch devices
 * and subtly tracks cursor on desktop pointers.
 */
export function MagneticButton({
  strength = 0.2,
  className = "",
  children,
  onMouseMove,
  onMouseLeave,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      onMouseMove?.(e);
      if (typeof window !== "undefined" && window.matchMedia("(hover: none)").matches) {
        return;
      }
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      setOffset({ x: dx, y: dy });
    },
    [onMouseMove, strength]
  );

  const handleLeave = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      onMouseLeave?.(e);
      setOffset({ x: 0, y: 0 });
    },
    [onMouseLeave]
  );

  return (
    <button
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
      }}
      className={`min-h-[44px] transition-transform duration-200 ease-out ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

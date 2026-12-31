"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, Lock, Sparkles, ArrowRight } from "lucide-react";
import { GlassHeartFallback } from "@/components/GlassHeart";

export interface GuestAccessGateProps {
  siteTitle: string;
  girlfriendName: string;
}

export function GuestAccessGate({
  siteTitle,
  girlfriendName,
}: GuestAccessGateProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const val = inputRef.current?.value;
    if (val && !code) {
      setCode(val);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || submitting) return;

    setSubmitting(true);
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch("/api/auth/guest/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
        signal: controller.signal,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Please check our secret code and try again.");
        setSubmitting(false);
        return;
      }
      router.refresh();
      window.setTimeout(() => {
        window.location.reload();
      }, 650);
    } catch {
      setError("Connection error or slow network. Please try again.");
      setSubmitting(false);
    } finally {
      window.clearTimeout(timer);
    }
  };

  return (
    <main className="relative min-h-dvh w-full flex flex-col items-center justify-center px-5 py-12 safe-inset-padding bg-gradient-to-br from-[#1d0d1e] via-[#261327] to-[#3f193c] text-[#FFF8FB] overflow-hidden">
      {/* Soft ambient aura */}
      <div
        className="pointer-events-none fixed inset-0 opacity-65"
        style={{
          background:
            "radial-gradient(circle at 25% 25%, rgba(255,105,158,0.22), transparent 55%), radial-gradient(circle at 75% 75%, rgba(232,197,160,0.16), transparent 55%)",
        }}
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 liquid-glass max-w-md w-full rounded-[34px] p-7 sm:p-10 text-center shadow-2xl"
      >
        <div className="flex justify-center mb-3">
          <GlassHeartFallback size={86} />
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF8FB]/10 border border-[#FFB7D5]/30 px-3.5 py-1 text-[10px] uppercase tracking-[0.24em] text-[#E8C5A0] font-semibold">
          <Lock className="w-3 h-3" />
          <span>Just For {girlfriendName}</span>
        </div>

        <h1 className="mt-4 font-serif text-3xl sm:text-4xl font-medium text-[#FFF8FB] text-glow-rose">
          {siteTitle}
        </h1>
        <p className="mt-2 font-serif italic text-sm sm:text-base text-[#FFE4EF]/85">
          Enter our secret code to unlock the universe made for you.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
          <input
            ref={inputRef}
            type="password"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Our personal access code..."
            aria-label="Personal access code"
            autoComplete="current-password"
            required
            className="w-full rounded-2xl bg-[#FFF8FB]/12 border border-[#FFB7D5]/35 px-4 py-3.5 text-center text-base text-[#FFF8FB] placeholder:text-[#FFE4EF]/45 focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
          />

          {error && (
            <p className="text-xs font-sans text-[#FFB7D5]" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !code.trim()}
            className="w-full min-h-[48px] rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white py-3.5 px-6 text-sm font-sans font-semibold shadow-[0_12px_32px_rgba(214,51,108,0.4)] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <Heart className="w-4 h-4 fill-[#FFF8FB]/30" />
            <span>{submitting ? "Unlocking..." : "Enter Our Universe"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-[#FFE4EF]/55">
          <Sparkles className="w-3 h-3 text-[#E8C5A0]" />
          <span>Protected private digital space</span>
        </div>
      </motion.div>

      <Link
        href="/admin/login"
        className="fixed bottom-4 right-4 z-10 text-[11px] font-sans text-[#FFE4EF]/40 hover:text-[#FFE4EF]/85 transition-colors"
      >
        Admin
      </Link>
    </main>
  );
}

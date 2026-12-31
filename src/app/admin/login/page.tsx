"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Heart, ArrowRight, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || loading) return;

    setLoading(true);
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
        signal: controller.signal,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Invalid admin password.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please retry.");
      setLoading(false);
    } finally {
      window.clearTimeout(timer);
    }
  };

  return (
    <main className="min-h-dvh w-full bg-gradient-to-br from-[#261327] via-[#3d173d] to-[#1a0a1b] flex flex-col items-center justify-center px-5 py-10 text-[#FFF8FB]">
      <div className="w-full max-w-md rounded-[32px] bg-[#FFF8FB]/10 backdrop-blur-2xl border border-[#FFB7D5]/30 p-7 sm:p-9 shadow-[0_28px_80px_rgba(0,0,0,0.45)]">
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#FFB7D5] to-[#D6336C] flex items-center justify-center shadow-lg">
            <ShieldCheck className="w-7 h-7 text-[#FFF8FB]" />
          </div>

          <span className="mt-4 text-[11px] font-sans uppercase tracking-[0.26em] text-[#E8C5A0]">
            Private Studio • Akash
          </span>
          <h1 className="mt-1.5 font-serif text-3xl font-medium text-[#FFF8FB]">
            Our Universe Admin
          </h1>
          <p className="mt-2 text-xs sm:text-sm font-sans text-[#FFE4EF]/75 leading-relaxed">
            Manage memories, love letters, music, custom quiz questions, and read
            her private replies.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="block text-[11px] uppercase tracking-[0.2em] text-[#FFB7D5] font-sans mb-2"
            >
              Admin Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#FFB7D5]/70 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your admin password"
                required
                className="w-full rounded-full bg-[#FFF8FB]/12 border border-[#FFB7D5]/35 pl-11 pr-4 py-3 text-base text-[#FFF8FB] placeholder:text-[#FFE4EF]/40 focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-rose-500/20 border border-rose-300/40 px-4 py-2.5 text-xs text-rose-100"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white py-3.5 text-sm font-sans font-semibold shadow-xl hover:brightness-110 active:scale-[0.99] disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{loading ? "Verifying..." : "Enter Dashboard"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between text-xs text-[#FFE4EF]/65">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 hover:text-[#FFB7D5] transition-colors"
          >
            <Heart className="w-3.5 h-3.5 text-[#FF699E]" />
            <span>Back to Our Universe</span>
          </Link>
          <span>HTTP-only Session</span>
        </div>
      </div>
    </main>
  );
}

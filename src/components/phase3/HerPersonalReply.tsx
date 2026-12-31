"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PenTool,
  Heart,
  ShieldCheck,
  Trash2,
  Edit3,
  Send,
  MailCheck,
  AlertCircle,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import type {
  PersonalReplyFields,
  Phase3SessionSubmission,
  SubmissionStatus,
} from "@/types/phase3";
import {
  EMPTY_PERSONAL_REPLY,
  submissionService,
} from "@/lib/submission/submissionService";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

interface ReplyFieldConfig {
  key: keyof PersonalReplyFields;
  label: string;
  placeholder: string;
}

const REPLY_FIELDS: ReplyFieldConfig[] = [
  {
    key: "personalMessage",
    label: "Your personal message for me",
    placeholder: "Write anything in your heart—English, Hindi, Hinglish, or emojis...",
  },
  {
    key: "newYearWishForMe",
    label: "Your New Year wish for me",
    placeholder: "What do you wish for me in 2027?",
  },
  {
    key: "biggestWishForUs2027",
    label: "Your biggest wish for us in 2027",
    placeholder: "Our big dream or quiet hope for this year...",
  },
  {
    key: "neverToldMe",
    label: "Something you have always wanted to tell me",
    placeholder: "A secret thought or sweet confession...",
  },
  {
    key: "improveTogether",
    label: "Something you want us to improve together",
    placeholder: "So we grow stronger, kinder, and closer...",
  },
  {
    key: "promiseFor2027",
    label: "A promise for 2027",
    placeholder: "One promise we hold onto together...",
  },
  {
    key: "favouriteMoment2026",
    label: "Your favourite moment from 2026",
    placeholder: "The memory from 2026 that still makes you smile...",
  },
  {
    key: "messageForFutureSelves",
    label: "A message for our future selves",
    placeholder: "A note we can re-read together years from now...",
  },
];

type ReplyViewMode = "writing" | "review" | "confirm" | "sealing" | "sealed";

export interface HerPersonalReplyProps {
  sessionDraft: Phase3SessionSubmission;
  submissionStatus: SubmissionStatus;
  dbConfigured?: boolean;
  authorName?: string;
  onReplyChange: (next: PersonalReplyFields) => void;
  onClearDraft: () => void;
  onSubmissionStatusChange: (status: SubmissionStatus) => void;
  onContinueToBucketList: () => void;
}

export function HerPersonalReplyChapter({
  sessionDraft,
  submissionStatus,
  dbConfigured = false,
  authorName = "Akash",
  onReplyChange,
  onClearDraft,
  onSubmissionStatusChange,
  onContinueToBucketList,
}: HerPersonalReplyProps) {
  const [viewMode, setViewMode] = useState<ReplyViewMode>(
    submissionStatus.state === "preview_saved" ||
      submissionStatus.state === "delivered"
      ? "sealed"
      : "writing"
  );
  const [confirmClear, setConfirmClear] = useState(false);
  const [sealStep, setSealStep] = useState<0 | 1 | 2 | 3>(0);

  const reply = sessionDraft.personalReply;

  const totalChars = useMemo(
    () =>
      Object.values(reply).reduce(
        (sum, val) => sum + (typeof val === "string" ? val.length : 0),
        0
      ),
    [reply]
  );

  const filledCount = useMemo(
    () =>
      Object.values(reply).filter(
        (val) => typeof val === "string" && val.trim().length > 0
      ).length,
    [reply]
  );

  const handleFieldChange = (
    key: keyof PersonalReplyFields,
    value: string
  ) => {
    const next = { ...reply, [key]: value };
    onReplyChange(next);
  };

  const handleSealAndSubmit = async (simulateFailure = false) => {
    if (
      submissionStatus.state === "submitting" ||
      submissionStatus.state === "preview_saved" ||
      submissionStatus.state === "delivered"
    ) {
      return;
    }

    setViewMode("sealing");
    setSealStep(0);
    onSubmissionStatusChange({
      state: "submitting",
      mode: dbConfigured ? "database" : "local-preview",
      message: "Sealing your letter...",
      updatedAt: null,
      submissionId: null,
    });

    // Step 1: Paper folds -> Step 2: Envelope closes + wax seal -> Step 3: Flies to mailbox
    window.setTimeout(() => setSealStep(1), 350);
    window.setTimeout(() => setSealStep(2), 900);
    window.setTimeout(() => setSealStep(3), 1450);

    const [status] = await Promise.all([
      submissionService.submitAll(sessionDraft, {
        simulateFailure,
        dbConfigured,
      }),
      new Promise<void>((resolve) => window.setTimeout(resolve, 1850)),
    ]);

    onSubmissionStatusChange(status);
    if (status.state === "error") {
      setViewMode("review");
    } else {
      setViewMode("sealed");
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="relative z-20 min-h-dvh w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-16 pb-8 safe-inset-padding"
      aria-label="Now It's Your Turn, My Love"
    >
      {/* Writing Desk Header */}
      <header className="text-center max-w-xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF8FB]/80 px-4 py-1 text-[10px] sm:text-xs uppercase tracking-[0.24em] text-[#D6336C] font-semibold">
          <PenTool className="w-3.5 h-3.5 text-[#E8C5A0]" />
          <span>Writing Desk • For Your Heart</span>
        </div>
        <h2 className="mt-2 font-serif text-2xl sm:text-4xl font-medium text-[#261327]">
          Now It&apos;s Your Turn, My Love
        </h2>
        <p className="mt-2 font-serif italic text-sm sm:text-lg text-[#D6336C] leading-relaxed">
          I&apos;ve shared a little piece of my heart with you.
          <br />
          Now I&apos;d love to hear what&apos;s in yours.
        </p>
      </header>

      {/* Main Writing Desk Surface */}
      <div className="my-4 w-full max-w-2xl">
        <AnimatePresence mode="wait">
          {viewMode === "writing" && (
            <motion.div
              key="desk-writing"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="relative rounded-[32px] bg-[#FFF8FB]/92 backdrop-blur-xl border-2 border-[#E8C5A0]/65 shadow-[0_24px_70px_rgba(214,51,108,0.18)] p-5 sm:p-8 text-[#261327]"
            >
              {/* Desk decorative roses & pen bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#FFB7D5]/45">
                <div className="flex items-center gap-2 text-xs font-sans text-[#D6336C] font-medium">
                  <span>🌹</span>
                  <span>
                    {filledCount} / {REPLY_FIELDS.length} prompts written
                  </span>
                </div>
                <span className="text-[11px] font-sans text-[#261327]/60 tabular-nums">
                  {totalChars} characters
                </span>
              </div>

              {/* Privacy Notice */}
              <div className="mt-4 rounded-2xl bg-[#FFE4EF]/70 px-4 py-2.5 flex items-start gap-2.5 text-xs text-[#261327]/80">
                <ShieldCheck className="w-4 h-4 text-[#D6336C] shrink-0 mt-0.5" />
                {dbConfigured ? (
                  <span>
                    All fields are optional. Only <strong>{authorName}</strong>{" "}
                    can read your sealed letter inside his private dashboard,
                    and nothing is stored until you tap Seal.
                  </span>
                ) : (
                  <span>
                    All fields are optional. Once MongoDB Atlas is connected,
                    only <strong>{authorName}</strong> can read your sealed
                    letter. In preview mode, drafts stay strictly in temporary
                    session memory.
                  </span>
                )}
              </div>

              {/* 8 Optional Long-Form Inputs */}
              <div className="mt-4 max-h-[46dvh] overflow-y-auto pr-1 space-y-4">
                {REPLY_FIELDS.map((field) => {
                  const val = reply[field.key];
                  return (
                    <div key={field.key} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`reply-${field.key}`}
                          className="font-serif text-sm sm:text-base font-medium text-[#261327]"
                        >
                          {field.label}
                        </label>
                        <span className="text-[10px] font-sans text-[#261327]/50 tabular-nums shrink-0">
                          {val.length} chars
                        </span>
                      </div>
                      <textarea
                        id={`reply-${field.key}`}
                        rows={2}
                        value={val}
                        onChange={(e) =>
                          handleFieldChange(field.key, e.target.value)
                        }
                        placeholder={field.placeholder}
                        className="w-full rounded-2xl bg-white/85 border border-[#FFB7D5]/75 px-3.5 py-2.5 text-sm text-[#261327] placeholder:text-[#261327]/40 focus:outline-none focus:ring-2 focus:ring-[#FF699E] resize-y"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Desk Footer Actions */}
              <div className="mt-5 pt-4 border-t border-[#FFB7D5]/45 flex flex-wrap items-center justify-between gap-3">
                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    disabled={totalChars === 0}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] px-4 py-2 text-xs font-sans font-medium text-[#261327]/80 hover:bg-[#FFB7D5]/60 disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Draft</span>
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onReplyChange({ ...EMPTY_PERSONAL_REPLY });
                        onClearDraft();
                        setConfirmClear(false);
                      }}
                      className="rounded-full bg-[#D6336C] text-white px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      Confirm Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="text-xs text-[#261327]/70 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <MagneticButton
                  type="button"
                  onClick={() => setViewMode("review")}
                  className="rounded-full bg-[#D6336C] text-white px-6 py-2.5 text-xs sm:text-sm font-sans font-semibold shadow-lg hover:bg-[#b82558] cursor-pointer inline-flex items-center gap-2"
                >
                  <span>Review &amp; Seal Letter</span>
                  <ArrowRight className="w-4 h-4" />
                </MagneticButton>
              </div>
            </motion.div>
          )}

          {viewMode === "review" && (
            <motion.div
              key="desk-review"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-[32px] bg-[#FFF8FB]/95 border-2 border-[#E8C5A0]/70 p-6 sm:p-8 text-[#261327] shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-2xl font-medium">
                  Review Your Letter
                </h3>
                <button
                  type="button"
                  onClick={() => setViewMode("writing")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] px-3.5 py-1.5 text-xs font-sans font-semibold text-[#D6336C] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Letter</span>
                </button>
              </div>

              {submissionStatus.state === "error" && (
                <div className="mt-3 rounded-2xl bg-rose-50 border border-rose-300 px-4 py-3 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submissionStatus.message}</span>
                </div>
              )}

              <div className="mt-4 max-h-[42dvh] overflow-y-auto space-y-3 pr-1">
                {REPLY_FIELDS.map((f) => {
                  const val = reply[f.key].trim();
                  return (
                    <div
                      key={f.key}
                      className="rounded-2xl bg-[#FFE4EF]/45 px-4 py-3"
                    >
                      <p className="font-sans text-[11px] uppercase tracking-[0.15em] text-[#D6336C] font-semibold">
                        {f.label}
                      </p>
                      <p className="mt-1 font-serif text-sm whitespace-pre-wrap text-[#261327]/90">
                        {val || "Left blank (optional)"}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setViewMode("writing")}
                  className="text-xs font-sans text-[#261327]/70 hover:text-[#D6336C] cursor-pointer"
                >
                  ← Back to writing desk
                </button>

                <MagneticButton
                  type="button"
                  onClick={() => setViewMode("confirm")}
                  className="rounded-full bg-[#D6336C] text-white px-7 py-3 text-sm font-sans font-semibold shadow-xl hover:bg-[#b82558] cursor-pointer inline-flex items-center gap-2"
                >
                  <Heart className="w-4 h-4 fill-[#FFB7D5]" />
                  <span>Seal My Letter With Love ♡</span>
                </MagneticButton>
              </div>
            </motion.div>
          )}

          {viewMode === "confirm" && (
            <motion.div
              key="desk-confirm"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-[32px] bg-[#FFF8FB] border-2 border-[#E8C5A0] p-7 sm:p-9 text-center text-[#261327] shadow-2xl"
            >
              <Heart className="w-10 h-10 text-[#D6336C] fill-[#FF699E] mx-auto" />
              <h3 className="mt-3 font-serif text-2xl font-medium">
                Ready to seal your letter?
              </h3>
              {dbConfigured ? (
                <p className="mt-2 font-sans text-xs sm:text-sm text-[#261327]/75 max-w-md mx-auto leading-relaxed">
                  Your letter will be <strong>privately saved for {authorName}</strong>{" "}
                  only when you confirm below. Unfinished drafts are never stored
                  without your permission.
                </p>
              ) : (
                <p className="mt-2 font-sans text-xs sm:text-sm text-[#261327]/75 max-w-md mx-auto leading-relaxed">
                  Running in <strong>Local Preview Mode</strong>: your letter will
                  be sealed inside this browser session with a preview animation
                  (live delivery activates once MongoDB Atlas is connected).
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewMode("review")}
                  className="rounded-full bg-[#FFE4EF] text-[#261327] px-5 py-2.5 text-xs font-sans font-semibold cursor-pointer"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={() => handleSealAndSubmit(false)}
                  className="rounded-full bg-[#D6336C] text-white px-7 py-2.5 text-sm font-sans font-semibold shadow-lg hover:bg-[#b82558] cursor-pointer inline-flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Confirm &amp; Seal ♡</span>
                </button>
              </div>
            </motion.div>
          )}

          {viewMode === "sealing" && (
            <motion.div
              key="desk-sealing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-[32px] liquid-glass-light p-10 text-center text-[#261327] shadow-2xl flex flex-col items-center justify-center min-h-[280px]"
            >
              <motion.div
                animate={{
                  scaleY: sealStep >= 1 ? 0.85 : 1,
                  y: sealStep >= 3 ? -60 : 0,
                  opacity: sealStep >= 3 ? 0 : 1,
                }}
                transition={{ duration: 0.55 }}
                className="relative w-56 h-36 rounded-2xl bg-gradient-to-br from-[#FFE4EF] to-[#FFB7D5] border-2 border-[#E8C5A0] shadow-xl flex items-center justify-center"
              >
                {sealStep >= 2 && (
                  <motion.div
                    initial={{ scale: 1.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="w-12 h-12 rounded-full bg-[#C91F49] border-2 border-[#E8C5A0] flex items-center justify-center shadow-lg"
                  >
                    <Heart className="w-5 h-5 text-[#FFE4EF] fill-[#FFE4EF]" />
                  </motion.div>
                )}
              </motion.div>

              <p className="mt-6 font-serif italic text-lg text-[#D6336C]">
                {sealStep === 0 && "Folding your letter gently..."}
                {sealStep === 1 && "Closing the blush envelope..."}
                {sealStep === 2 && "Stamping with a heart wax seal..."}
                {sealStep === 3 && "Flying into the glowing mailbox..."}
              </p>
            </motion.div>
          )}

          {viewMode === "sealed" && (
            <motion.div
              key="desk-sealed"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-[32px] liquid-glass-light p-8 sm:p-10 text-center text-[#261327] shadow-2xl"
            >
              <div className="w-14 h-14 rounded-full bg-[#FFE4EF] mx-auto flex items-center justify-center text-[#D6336C]">
                <MailCheck className="w-7 h-7" />
              </div>
              <h3 className="mt-4 font-serif text-2xl sm:text-3xl font-medium">
                {submissionStatus.state === "delivered"
                  ? "Sealed & Delivered With Love ♡"
                  : "Letter Sealed (Preview Mode) ♡"}
              </h3>
              <p className="mt-2 font-sans text-xs sm:text-sm text-[#261327]/75 max-w-md mx-auto leading-relaxed">
                {submissionStatus.message}
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#FFF8FB]/80 px-4 py-1.5 text-[11px] font-sans text-[#D6336C] font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-[#E8C5A0]" />
                <span>
                  {submissionStatus.state === "delivered"
                    ? `Privately received for ${authorName}`
                    : "Duplicate submission locked for this preview"}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Continue to Bucket List */}
      <MagneticButton
        type="button"
        onClick={onContinueToBucketList}
        className="liquid-glass-light inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-sans font-semibold text-[#D6336C] shadow-lg hover:scale-[1.03] cursor-pointer"
      >
        <span>Our 2027 Bucket List ♡</span>
        <ArrowRight className="w-4 h-4" />
      </MagneticButton>
    </motion.section>
  );
}

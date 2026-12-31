"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  ChevronLeft,
  ChevronRight,
  SkipForward,
  CheckCircle2,
  Edit3,
  ShieldCheck,
  Sparkles,
  Gift,
} from "lucide-react";
import type {
  QuizAnswerRecord,
  QuizAnswerValue,
  QuizQuestion,
  SubmissionStatus,
} from "@/types/phase3";
import {
  submissionService,
  upsertQuizAnswer,
} from "@/lib/submission/submissionService";
import { MagneticButton } from "@/components/RomanticMicroInteractions";

export interface LoveQuizProps {
  questions: QuizQuestion[];
  initialAnswers: QuizAnswerRecord[];
  sessionId: string;
  dbConfigured?: boolean;
  authorName?: string;
  onAnswersChange: (next: QuizAnswerRecord[]) => void;
  onCompleteToGift: () => void;
}

function formatAnswerDisplay(
  question: QuizQuestion,
  value: QuizAnswerValue
): string {
  if (value === null || value === undefined || value === "") {
    return "Skipped";
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return "Skipped";
    if (question.type === "fill_in_blanks") {
      return value.filter(Boolean).join(" • ") || "Skipped";
    }
    const labels = value.map(
      (id) => question.options?.find((o) => o.id === id)?.label ?? id
    );
    return labels.join(", ");
  }
  if (typeof value === "number") {
    return `${value} / 10 ♡`;
  }
  if (question.type === "this_or_that" && question.pair) {
    return (
      question.pair.find((p) => p.id === value)?.label ?? String(value)
    );
  }
  if (question.options) {
    const found = question.options.find((o) => o.id === value);
    return found ? `${found.emoji ? `${found.emoji} ` : ""}${found.label}` : String(value);
  }
  if (question.type === "yes_no") {
    return value === "yes" ? "Yes ♡" : "Not yet";
  }
  return String(value);
}

function checkFactualCorrect(
  question: QuizQuestion,
  value: QuizAnswerValue
): boolean | undefined {
  if (!question.isFactual || question.correctAnswer === undefined || value === null) {
    return undefined;
  }
  if (Array.isArray(question.correctAnswer) && Array.isArray(value)) {
    const sortedA = [...question.correctAnswer].sort().join("|");
    const sortedB = [...value].sort().join("|");
    return sortedA === sortedB;
  }
  return String(value).trim().toLowerCase() ===
    String(question.correctAnswer).trim().toLowerCase();
}

export function LoveQuiz({
  questions,
  initialAnswers,
  sessionId,
  dbConfigured = false,
  authorName = "Akash",
  onAnswersChange,
  onCompleteToGift,
}: LoveQuizProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isReviewing, setIsReviewing] = useState(false);
  const [quizStatus, setQuizStatus] = useState<SubmissionStatus | null>(null);
  const [reactionBanner, setReactionBanner] = useState<string | null>(null);
  const [failedPhotos, setFailedPhotos] = useState<Record<string, boolean>>({});
  const [burstSeed, setBurstSeed] = useState(1);
  const reactionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (reactionTimerRef.current) {
        window.clearTimeout(reactionTimerRef.current);
      }
    };
  }, []);

  const activeQuestionIds = useMemo(
    () => new Set(questions.map((q) => q.id)),
    [questions]
  );

  const answersMap = useMemo(() => {
    const map = new Map<string, QuizAnswerRecord>();
    initialAnswers.forEach((rec) => {
      if (activeQuestionIds.has(rec.questionId)) {
        map.set(rec.questionId, rec);
      }
    });
    return map;
  }, [activeQuestionIds, initialAnswers]);

  const safeIdx = Math.min(currentIdx, Math.max(0, questions.length - 1));
  const currentQuestion = questions[safeIdx];
  const currentRecord = currentQuestion
    ? answersMap.get(currentQuestion.id)
    : undefined;

  const commitAnswer = useCallback(
    (
      question: QuizQuestion,
      value: QuizAnswerValue,
      skipped = false
    ) => {
      const record: QuizAnswerRecord = {
        questionId: question.id,
        questionText: question.prompt,
        answer: value,
        skipped,
        submittedAt: new Date().toISOString(),
        sessionId,
        isCorrectFactual: skipped
          ? undefined
          : checkFactualCorrect(question, value),
      };
      const next = upsertQuizAnswer(initialAnswers, record);
      onAnswersChange(next);
      submissionService.saveDraft({ quizAnswers: next });
    },
    [initialAnswers, onAnswersChange, sessionId]
  );

  const showReaction = useCallback((note?: string) => {
    if (!note) return;
    setReactionBanner(note);
    if (reactionTimerRef.current) {
      window.clearTimeout(reactionTimerRef.current);
    }
    reactionTimerRef.current = window.setTimeout(() => {
      setReactionBanner((prev) => (prev === note ? null : prev));
    }, 2200);
  }, []);

  const handleNext = () => {
    if (!currentQuestion) return;
    if (!currentRecord) {
      commitAnswer(currentQuestion, null, true);
    } else {
      showReaction(currentQuestion.reactionNote);
    }

    if (safeIdx >= questions.length - 1) {
      setIsReviewing(true);
    } else {
      setCurrentIdx(safeIdx + 1);
    }
  };

  const handleSkip = () => {
    if (!currentQuestion) return;
    commitAnswer(currentQuestion, null, true);
    if (safeIdx >= questions.length - 1) {
      setIsReviewing(true);
    } else {
      setCurrentIdx(safeIdx + 1);
    }
  };

  const handlePrev = () => {
    if (safeIdx > 0) setCurrentIdx(safeIdx - 1);
  };

  const handleSubmitQuiz = async () => {
    if (quizStatus?.state === "submitting") return;
    setQuizStatus({
      state: "submitting",
      mode: dbConfigured ? "database" : "local-preview",
      message: "Saving your answers...",
      updatedAt: null,
      submissionId: null,
    });

    // Map MCQ option IDs to readable option labels so Akash reads exact chosen answers in Admin
    const formattedRecords: QuizAnswerRecord[] = questions.map((q) => {
      const rec = answersMap.get(q.id);
      const val = rec?.answer ?? null;
      const isEmptyString = typeof val === "string" && val.trim() === "";
      const isEmptyArray = Array.isArray(val) && val.length === 0;
      const skipped = !rec || rec.skipped || val === null || isEmptyString || isEmptyArray;

      let readableAnswer: QuizAnswerValue = val;
      if (!skipped && q.options && typeof val === "string") {
        readableAnswer = q.options.find((o) => o.id === val)?.label ?? val;
      } else if (!skipped && Array.isArray(val) && q.options) {
        readableAnswer = val.map(
          (id) => q.options?.find((o) => o.id === id)?.label ?? id
        );
      }

      return {
        questionId: q.id,
        questionText: q.prompt,
        answer: skipped ? null : readableAnswer,
        skipped,
        submittedAt: rec?.submittedAt ?? new Date().toISOString(),
        sessionId,
      };
    });

    const res = await submissionService.submitQuiz(
      sessionId,
      formattedRecords,
      dbConfigured
    );
    setQuizStatus(res);
    if (res.state === "delivered" || res.state === "preview_saved") {
      setBurstSeed((s) => s + 1);
    }
  };

  const progressRatio = isReviewing
    ? 1
    : (safeIdx + 1) / Math.max(1, questions.length);

  const isSubmitted =
    quizStatus?.state === "delivered" || quizStatus?.state === "preview_saved";

  const answeredCount = useMemo(
    () =>
      questions.filter((q) => {
        const rec = answersMap.get(q.id);
        if (!rec || rec.skipped || rec.answer === null) return false;
        if (typeof rec.answer === "string") return rec.answer.trim().length > 0;
        if (Array.isArray(rec.answer)) return rec.answer.some(Boolean);
        return true;
      }).length,
    [answersMap, questions]
  );

  if (!currentQuestion && !isReviewing) return null;

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55 }}
      className="relative z-20 flex-1 min-h-full w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      aria-label="Our Love Quiz"
    >
      {/* Quiz Heading & Heart Progress Header */}
      <header className="w-full max-w-xl flex flex-col items-center gap-2 text-center shrink-0">
        <span className="font-sans text-[10px] sm:text-xs uppercase tracking-[0.24em] text-[#D6336C]/90 font-semibold inline-flex items-center gap-1.5">
          <Heart className="w-3.5 h-3.5 fill-[#FF699E] text-[#D6336C] animate-pulse" />
          <span>
            {isSubmitted
              ? "Girlfriend Exam Passed 🎀"
              : isReviewing
              ? "Review Your Answers"
              : `${safeIdx + 1}/${questions.length} • Question ${safeIdx + 1} of ${questions.length}`}
          </span>
        </span>

        <h2 className="font-serif text-[clamp(1.35rem,5vw,2rem)] font-medium text-[#261327] leading-tight">
          Guddu, Let&apos;s Test Our Love 😭❤️
        </h2>
        <p className="font-serif italic text-xs sm:text-sm text-[#261327]/78">
          Answer honestly baby, {authorName} is watching your answers 😂
        </p>

        {/* Animated Heart-Shaped Progress Bar */}
        <div className="mt-0.5 w-full max-w-sm flex items-center gap-2.5">
          <div className="flex-1 h-2 rounded-full bg-[#FFF8FB]/75 overflow-hidden border border-[#FFB7D5]/65">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#FFB7D5] via-[#FF699E] to-[#E8C5A0]"
              initial={false}
              animate={{ width: `${Math.round(progressRatio * 100)}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>
          <span className="text-[11px] font-sans font-semibold text-[#D6336C] shrink-0">
            {isReviewing ? `${questions.length}/${questions.length}` : `${safeIdx + 1}/${questions.length}`}
          </span>
        </div>
      </header>

      {/* Main Question, Review, or Celebration Card */}
      <div className="my-3 w-full max-w-xl">
        <AnimatePresence mode="wait">
          {isSubmitted ? (
            <motion.div
              key="quiz-submitted-celebration"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="relative overflow-hidden liquid-glass-light rounded-[30px] border border-[#FF699E]/45 p-6 sm:p-8 shadow-2xl text-center text-[#261327] space-y-4"
            >
              {/* Cute Heart Explosion & Floating Kiss Emojis */}
              <div
                key={burstSeed}
                className="pointer-events-none absolute inset-0 overflow-hidden"
                aria-hidden="true"
              >
                {["😘", "💋", "❤️", "💗", "🎀", "🥰", "💋", "😘", "💖", "💋"].map(
                  (emoji, i) => {
                    const angle = (i / 10) * Math.PI * 2;
                    const dist = 68 + (i % 3) * 32;
                    return (
                      <motion.span
                        key={`${burstSeed}-${i}`}
                        initial={{
                          opacity: 0,
                          x: 0,
                          y: 0,
                          scale: 0.4,
                        }}
                        animate={{
                          opacity: [0, 1, 1, 0],
                          x: Math.cos(angle) * dist,
                          y: Math.sin(angle) * dist - 22,
                          scale: [0.5, 1.25, 1, 0.7],
                          rotate: (i % 2 === 0 ? 1 : -1) * 22,
                        }}
                        transition={{
                          duration: 2.1,
                          delay: i * 0.06,
                          ease: "easeOut",
                        }}
                        className="absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 text-2xl sm:text-3xl"
                      >
                        {emoji}
                      </motion.span>
                    );
                  }
                )}
              </div>

              <div className="relative z-10 mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-[#FF699E] to-[#D6336C] text-white flex items-center justify-center shadow-[0_10px_28px_rgba(214,51,108,0.35)]">
                <Heart className="w-7 h-7 fill-white/40 animate-pulse" />
              </div>

              <h3 className="relative z-10 font-serif text-[clamp(1.45rem,5.5vw,2rem)] font-medium text-[#D6336C] leading-snug">
                Congratulations Guddu! 🎀
              </h3>

              <p className="relative z-10 font-serif text-base sm:text-lg text-[#261327]/90 leading-relaxed">
                You have successfully passed the girlfriend exam with unlimited
                marks because my baby is already perfect. 😭❤️
              </p>

              <p className="relative z-10 font-serif italic text-lg sm:text-xl font-semibold text-[#D6336C]">
                I LOVEEEE YOUUUU MERI GUDDUUUU! 😘💋
              </p>

              <div className="relative z-10 rounded-2xl bg-[#FFF8FB]/85 border border-[#FFB7D5]/60 px-4 py-2.5 text-xs font-sans text-[#261327]/80 inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#D6336C] shrink-0" />
                <span>{quizStatus?.message}</span>
              </div>

              <div className="relative z-10 pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <MagneticButton
                  type="button"
                  onClick={onCompleteToGift}
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white px-7 py-3 text-sm sm:text-base font-sans font-semibold shadow-lg hover:scale-[1.02] cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  <span>Open Your Gift ♡</span>
                </MagneticButton>

                <button
                  type="button"
                  onClick={() => setBurstSeed((s) => s + 1)}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FFE4EF] border border-[#FFB7D5] px-5 py-2.5 text-xs sm:text-sm font-sans font-semibold text-[#D6336C] cursor-pointer"
                >
                  <span>More Kisses 😘</span>
                </button>
              </div>
            </motion.div>
          ) : !isReviewing && currentQuestion ? (
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="liquid-glass-light rounded-[30px] p-6 sm:p-8 shadow-2xl text-[#261327]"
            >
              <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#261327] leading-snug">
                {currentQuestion.prompt}
              </h3>
              {currentQuestion.hint && (
                <p className="mt-1.5 font-sans text-xs sm:text-sm text-[#261327]/65">
                  {currentQuestion.hint}
                </p>
              )}

              {/* Optional Photo for photo_based questions */}
              {currentQuestion.type === "photo_based" &&
                currentQuestion.photoSrc && (
                  <div className="mt-4 flex flex-col items-center gap-3">
                    {!failedPhotos[currentQuestion.id] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={currentQuestion.photoSrc}
                        alt={currentQuestion.photoAlt ?? currentQuestion.prompt}
                        onError={() =>
                          setFailedPhotos((p) => ({
                            ...p,
                            [currentQuestion.id]: true,
                          }))
                        }
                        className="max-h-48 w-auto rounded-2xl border-4 border-white shadow-md object-contain"
                      />
                    ) : (
                      <div className="py-8 px-6 rounded-2xl bg-[#FFE4EF] font-serif italic text-[#D6336C]">
                        Our Cherished Memory
                      </div>
                    )}
                    <textarea
                      rows={3}
                      value={
                        typeof currentRecord?.answer === "string"
                          ? currentRecord.answer
                          : ""
                      }
                      onChange={(e) =>
                        commitAnswer(currentQuestion, e.target.value, false)
                      }
                      placeholder="Write the memory that came to your heart..."
                      className="w-full rounded-2xl bg-[#FFF8FB]/90 border border-[#FFB7D5]/70 px-4 py-3 text-base text-[#261327] placeholder:text-[#261327]/45 focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
                    />
                  </div>
                )}

              {/* Short Text (One-Word / Single-Line) */}
              {currentQuestion.type === "short_text" && (
                <input
                  type="text"
                  value={
                    typeof currentRecord?.answer === "string"
                      ? currentRecord.answer
                      : ""
                  }
                  onChange={(e) =>
                    commitAnswer(currentQuestion, e.target.value, false)
                  }
                  placeholder={
                    currentQuestion.placeholder || "Type your answer here..."
                  }
                  className="mt-5 w-full rounded-2xl bg-[#FFF8FB]/95 border border-[#FFB7D5]/80 px-4 py-3.5 text-base text-[#261327] placeholder:text-[#261327]/45 focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
                />
              )}

              {/* Long Paragraph / One-Line Wish */}
              {currentQuestion.type === "long_paragraph" && (
                <textarea
                  rows={currentQuestion.placeholder ? 3 : 4}
                  value={
                    typeof currentRecord?.answer === "string"
                      ? currentRecord.answer
                      : ""
                  }
                  onChange={(e) =>
                    commitAnswer(currentQuestion, e.target.value, false)
                  }
                  placeholder={
                    currentQuestion.placeholder ||
                    "Take all the space you want—English, Hindi, Hinglish, emojis..."
                  }
                  className="mt-5 w-full rounded-2xl bg-[#FFF8FB]/95 border border-[#FFB7D5]/80 px-4 py-3.5 text-base text-[#261327] placeholder:text-[#261327]/45 focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
                />
              )}

              {/* Single Choice / Multiple Choice */}
              {(currentQuestion.type === "single_choice" ||
                currentQuestion.type === "multiple_choice") &&
                currentQuestion.options && (
                  <div className="mt-5 grid grid-cols-1 gap-2.5">
                    {currentQuestion.options.map((opt) => {
                      const selected = currentRecord?.answer === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            commitAnswer(currentQuestion, opt.id, false)
                          }
                          className={`w-full min-h-[48px] text-left rounded-2xl px-4 py-3 text-sm font-sans transition-all cursor-pointer flex items-center gap-3 border ${
                            selected
                              ? "bg-[#FF699E]/20 border-[#D6336C] text-[#261327] shadow-[0_0_20px_rgba(255,105,158,0.28)]"
                              : "bg-[#FFF8FB]/75 border-white/80 text-[#261327]/85 hover:border-[#FFB7D5]"
                          }`}
                        >
                          {opt.emoji && (
                            <span className="text-lg shrink-0">{opt.emoji}</span>
                          )}
                          <span className="flex-1">{opt.label}</span>
                          {selected && (
                            <Heart className="w-4 h-4 text-[#D6336C] fill-[#FF699E] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

              {/* Multiple Selection */}
              {currentQuestion.type === "multiple_selection" &&
                currentQuestion.options && (
                  <div className="mt-5 grid grid-cols-1 gap-2.5">
                    {currentQuestion.options.map((opt) => {
                      const list = Array.isArray(currentRecord?.answer)
                        ? currentRecord.answer
                        : [];
                      const selected = list.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            const next = selected
                              ? list.filter((id) => id !== opt.id)
                              : [...list, opt.id];
                            commitAnswer(currentQuestion, next, next.length === 0);
                          }}
                          className={`w-full text-left rounded-2xl px-4 py-3 text-sm font-sans transition-all cursor-pointer flex items-center justify-between gap-3 border ${
                            selected
                              ? "bg-[#FF699E]/20 border-[#D6336C] shadow-[0_0_18px_rgba(255,105,158,0.24)]"
                              : "bg-[#FFF8FB]/75 border-white/80 hover:border-[#FFB7D5]"
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                              selected
                                ? "bg-[#D6336C] border-[#D6336C] text-white"
                                : "border-[#D6336C]/40 bg-white/70"
                            }`}
                          >
                            {selected && "✓"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

              {/* Yes or No */}
              {currentQuestion.type === "yes_no" && (
                <div className="mt-5 grid grid-cols-2 gap-3">
                  {[
                    { id: "yes", label: "Yes, definitely ♡" },
                    { id: "no", label: "Maybe ask me again" },
                  ].map((item) => {
                    const selected = currentRecord?.answer === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          commitAnswer(currentQuestion, item.id, false)
                        }
                        className={`rounded-2xl px-4 py-4 text-sm font-sans font-semibold border transition-all cursor-pointer ${
                          selected
                            ? "bg-[#FF699E]/22 border-[#D6336C] text-[#D6336C] shadow-[0_0_20px_rgba(255,105,158,0.28)]"
                            : "bg-[#FFF8FB]/80 border-white text-[#261327]/85 hover:border-[#FFB7D5]"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Emoji Selection */}
              {currentQuestion.type === "emoji_selection" &&
                currentQuestion.options && (
                  <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {currentQuestion.options.map((opt) => {
                      const selected = currentRecord?.answer === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            commitAnswer(currentQuestion, opt.id, false)
                          }
                          className={`rounded-2xl p-3 text-center border transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                            selected
                              ? "bg-[#FF699E]/22 border-[#D6336C] shadow-[0_0_20px_rgba(255,105,158,0.28)] scale-[1.02]"
                              : "bg-[#FFF8FB]/75 border-white hover:border-[#FFB7D5]"
                          }`}
                        >
                          <span className="text-2xl">{opt.emoji}</span>
                          <span className="text-xs font-sans text-[#261327]/85">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

              {/* Rating 1 to 10 */}
              {currentQuestion.type === "rating" && (
                <div className="mt-5 grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                    const selected = currentRecord?.answer === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() =>
                          commitAnswer(currentQuestion, num, false)
                        }
                        className={`rounded-2xl py-2.5 text-sm font-sans font-semibold border transition-all cursor-pointer flex flex-col items-center ${
                          selected
                            ? "bg-[#D6336C] border-[#D6336C] text-white shadow-[0_0_16px_rgba(214,51,108,0.4)]"
                            : "bg-[#FFF8FB]/80 border-white text-[#261327] hover:border-[#FF699E]"
                        }`}
                      >
                        <span>{num}</span>
                        <span className="text-[10px]">♡</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* This or That */}
              {currentQuestion.type === "this_or_that" &&
                currentQuestion.pair && (
                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentQuestion.pair.map((opt) => {
                      const selected = currentRecord?.answer === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            commitAnswer(currentQuestion, opt.id, false)
                          }
                          className={`rounded-2xl p-4 text-center border transition-all cursor-pointer flex flex-col items-center gap-2 ${
                            selected
                              ? "bg-[#FF699E]/22 border-[#D6336C] shadow-[0_0_22px_rgba(255,105,158,0.3)]"
                              : "bg-[#FFF8FB]/80 border-white hover:border-[#FFB7D5]"
                          }`}
                        >
                          <span className="text-2xl">{opt.emoji}</span>
                          <span className="font-serif text-sm text-[#261327]">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

              {/* Fill in the blanks */}
              {currentQuestion.type === "fill_in_blanks" && (
                <div className="mt-5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {Array.from({
                      length: currentQuestion.blankCount ?? 3,
                    }).map((_, bIdx) => {
                      const blanks = Array.isArray(currentRecord?.answer)
                        ? currentRecord.answer
                        : ["", "", ""];
                      return (
                        <input
                          key={bIdx}
                          type="text"
                          value={blanks[bIdx] ?? ""}
                          onChange={(e) => {
                            const updated = [
                              blanks[0] ?? "",
                              blanks[1] ?? "",
                              blanks[2] ?? "",
                            ];
                            updated[bIdx] = e.target.value;
                            commitAnswer(currentQuestion, updated, false);
                          }}
                          placeholder={`Word ${bIdx + 1}`}
                          aria-label={`Blank ${bIdx + 1}`}
                          className="rounded-xl bg-[#FFF8FB]/90 border border-[#FFB7D5]/70 px-3 py-2.5 text-base text-[#261327] focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Cute Reaction Toast */}
              <AnimatePresence>
                {reactionBanner && (
                  <motion.div
                    key="reaction-toast"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-4 rounded-2xl bg-[#FFE4EF]/90 px-4 py-2 text-xs font-serif italic text-[#D6336C] flex items-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#E8C5A0] shrink-0" />
                    <span>{reactionBanner}</span>
                  </motion.div>
                )}

                {currentQuestion.isFactual &&
                  currentRecord?.isCorrectFactual !== undefined && (
                    <motion.p
                      key="factual-toast"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mt-3 text-xs font-sans font-medium text-[#D6336C]"
                    >
                      {currentRecord.isCorrectFactual
                        ? "✓ Spot on, my love! ♡"
                        : "Haha, I'll convince you otherwise soon!"}
                    </motion.p>
                  )}
              </AnimatePresence>

              {/* Navigation Buttons */}
              <div className="mt-6 pt-4 border-t border-[#FFB7D5]/40 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={safeIdx === 0}
                  className="min-h-[44px] inline-flex items-center gap-1 rounded-full bg-[#FFF8FB]/85 px-4 py-2 text-xs sm:text-sm font-sans font-medium text-[#261327] disabled:opacity-35 hover:bg-white cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Prev</span>
                </button>

                <button
                  type="button"
                  onClick={handleSkip}
                  className="min-h-[44px] inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs sm:text-sm font-sans text-[#261327]/75 hover:text-[#D6336C] cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>Skip</span>
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-[#FFF8FB] px-5 py-2 text-xs sm:text-sm font-sans font-semibold shadow-md hover:bg-[#b82558] active:scale-95 transition-all cursor-pointer"
                >
                  <span>
                    {safeIdx >= questions.length - 1 ? "Review" : "Next"}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ) : (
            /* Review & Edit Answers Screen */
            <motion.div
              key="quiz-review"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="liquid-glass-light rounded-[30px] p-6 sm:p-8 shadow-2xl text-[#261327]"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-xl sm:text-2xl font-medium">
                  Your Answers Review
                </h3>
                <span className="text-xs font-sans text-[#D6336C] font-semibold">
                  {answeredCount} / {questions.length} answered
                </span>
              </div>

              <div className="mt-4 rounded-2xl bg-[#FFF8FB]/75 border border-[#E8C5A0]/60 px-4 py-3 flex items-start gap-2.5 text-xs text-[#261327]/80">
                <ShieldCheck className="w-4 h-4 text-[#D6336C] shrink-0 mt-0.5" />
                {dbConfigured ? (
                  <span>
                    Your submitted answers will be{" "}
                    <strong>privately visible only to {authorName}</strong>. Tap
                    Submit whenever you are ready.
                  </span>
                ) : (
                  <span>
                    Your submitted answers will be{" "}
                    <strong>privately visible only to {authorName}</strong>.
                    Currently in <strong>Local Preview Mode</strong>—answers
                    stay in temporary session memory until MongoDB Atlas is
                    connected.
                  </span>
                )}
              </div>

              {quizStatus?.state === "error" && (
                <div className="mt-3 rounded-2xl bg-rose-50 border border-rose-300 px-4 py-3 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-2">
                  <span>{quizStatus.message}</span>
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    className="min-h-[36px] rounded-full bg-rose-600 text-white px-3.5 py-1 text-xs font-semibold cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="mt-4 max-h-[38dvh] overflow-y-auto pr-1 space-y-2.5">
                {questions.map((q, idx) => {
                  const rec = answersMap.get(q.id);
                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl bg-[#FFF8FB]/80 border border-white/80 px-4 py-3 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-serif text-sm font-medium text-[#261327]">
                          {idx + 1}. {q.prompt}
                        </p>
                        <p className="mt-1 font-sans text-xs text-[#D6336C] break-words">
                          {rec ? formatAnswerDisplay(q, rec.answer) : "Skipped"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsReviewing(false);
                          setQuizStatus(null);
                          setCurrentIdx(idx);
                        }}
                        aria-label={`Edit question ${idx + 1}`}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-[#FFE4EF] text-[#D6336C] hover:bg-[#FFB7D5]/60 shrink-0 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                {quizStatus?.state !== "delivered" &&
                quizStatus?.state !== "preview_saved" ? (
                  <button
                    type="button"
                    disabled={quizStatus?.state === "submitting"}
                    onClick={handleSubmitQuiz}
                    className="min-h-[46px] inline-flex items-center gap-2 rounded-full bg-[#FF699E] text-white px-5 py-2.5 text-xs sm:text-sm font-sans font-semibold shadow-md hover:bg-[#D6336C] disabled:opacity-60 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {quizStatus?.state === "submitting"
                        ? "Sending..."
                        : dbConfigured
                        ? "Submit Quiz Answers ♡"
                        : "Save Quiz Preview"}
                    </span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-sans font-semibold text-[#D6336C]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{quizStatus.message}</span>
                  </span>
                )}

                <MagneticButton
                  type="button"
                  onClick={onCompleteToGift}
                  className="liquid-glass-light min-h-[46px] inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs sm:text-sm font-sans font-semibold text-[#D6336C] shadow-lg hover:scale-[1.02] cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  <span>Open Your Gift ♡</span>
                </MagneticButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Quick Skip Chapter */}
      {!isSubmitted && (
        <button
          type="button"
          onClick={onCompleteToGift}
          className="min-h-[44px] inline-flex items-center justify-center px-4 text-xs sm:text-sm font-sans text-[#261327]/75 hover:text-[#D6336C] transition-colors cursor-pointer"
        >
          Continue to Your Virtual Gift →
        </button>
      )}
    </motion.section>
  );
}

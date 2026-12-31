"use client";

import React, { useCallback, useMemo, useState } from "react";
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
  Gamepad2,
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
  onCompleteToGames: () => void;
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
  onCompleteToGames,
}: LoveQuizProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isReviewing, setIsReviewing] = useState(false);
  const [quizStatus, setQuizStatus] = useState<SubmissionStatus | null>(null);
  const [reactionBanner, setReactionBanner] = useState<string | null>(null);
  const [failedPhotos, setFailedPhotos] = useState<Record<string, boolean>>({});

  const answersMap = useMemo(() => {
    const map = new Map<string, QuizAnswerRecord>();
    initialAnswers.forEach((rec) => map.set(rec.questionId, rec));
    return map;
  }, [initialAnswers]);

  const currentQuestion = questions[currentIdx];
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
    window.setTimeout(() => {
      setReactionBanner((prev) => (prev === note ? null : prev));
    }, 2400);
  }, []);

  const handleNext = () => {
    if (!currentQuestion) return;
    if (!currentRecord) {
      commitAnswer(currentQuestion, null, true);
    } else {
      showReaction(currentQuestion.reactionNote);
    }

    if (currentIdx >= questions.length - 1) {
      setIsReviewing(true);
    } else {
      setCurrentIdx((idx) => idx + 1);
    }
  };

  const handleSkip = () => {
    if (!currentQuestion) return;
    commitAnswer(currentQuestion, null, true);
    if (currentIdx >= questions.length - 1) {
      setIsReviewing(true);
    } else {
      setCurrentIdx((idx) => idx + 1);
    }
  };

  const handlePrev = () => {
    if (currentIdx > 0) setCurrentIdx((idx) => idx - 1);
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
    const res = await submissionService.submitQuiz(
      sessionId,
      initialAnswers,
      dbConfigured
    );
    setQuizStatus(res);
  };

  const progressRatio = isReviewing
    ? 1
    : (currentIdx + 1) / Math.max(1, questions.length);

  if (!currentQuestion && !isReviewing) return null;

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55 }}
      className="relative z-20 min-h-dvh w-full flex flex-col items-center justify-between px-4 sm:px-6 pt-16 pb-8 safe-inset-padding"
      aria-label="Our Love Quiz"
    >
      {/* Top Heart Progress Header */}
      <header className="w-full max-w-xl flex flex-col items-center gap-2 text-center">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-[#D6336C] font-semibold">
          <Heart className="w-3.5 h-3.5 fill-[#FF699E] text-[#D6336C] animate-pulse" />
          <span>
            {isReviewing
              ? "Review Your Answers"
              : `Question ${currentIdx + 1} of ${questions.length}`}
          </span>
        </div>

        {/* Animated Heart-Shaped Progress Bar */}
        <div className="w-full max-w-sm flex items-center gap-2.5">
          <div className="flex-1 h-2 rounded-full bg-[#FFF8FB]/65 overflow-hidden border border-[#FFB7D5]/60">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#FFB7D5] via-[#FF699E] to-[#E8C5A0]"
              initial={false}
              animate={{ width: `${Math.round(progressRatio * 100)}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>
          <Heart className="w-4 h-4 text-[#D6336C] fill-[#FF699E]" />
        </div>
      </header>

      {/* Main Question or Review Card */}
      <div className="my-4 w-full max-w-xl">
        <AnimatePresence mode="wait">
          {!isReviewing && currentQuestion ? (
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
                      className="w-full rounded-2xl bg-[#FFF8FB]/85 border border-[#FFB7D5]/70 px-4 py-3 text-sm text-[#261327] placeholder:text-[#261327]/40 focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
                    />
                  </div>
                )}

              {/* Short Text */}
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
                  placeholder="Type your answer here..."
                  className="mt-5 w-full rounded-2xl bg-[#FFF8FB]/85 border border-[#FFB7D5]/70 px-4 py-3.5 text-sm sm:text-base text-[#261327] placeholder:text-[#261327]/40 focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
                />
              )}

              {/* Long Paragraph */}
              {currentQuestion.type === "long_paragraph" && (
                <textarea
                  rows={4}
                  value={
                    typeof currentRecord?.answer === "string"
                      ? currentRecord.answer
                      : ""
                  }
                  onChange={(e) =>
                    commitAnswer(currentQuestion, e.target.value, false)
                  }
                  placeholder="Take all the space you want—English, Hindi, Hinglish, emojis..."
                  className="mt-5 w-full rounded-2xl bg-[#FFF8FB]/85 border border-[#FFB7D5]/70 px-4 py-3.5 text-sm sm:text-base text-[#261327] placeholder:text-[#261327]/40 focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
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
                          className={`w-full text-left rounded-2xl px-4 py-3 text-sm font-sans transition-all cursor-pointer flex items-center gap-3 border ${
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
                          className="rounded-xl bg-[#FFF8FB]/85 border border-[#FFB7D5]/70 px-3 py-2.5 text-sm text-[#261327] focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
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
                  disabled={currentIdx === 0}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FFF8FB]/75 px-3.5 py-2 text-xs font-sans font-medium text-[#261327] disabled:opacity-35 hover:bg-white cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  onClick={handleSkip}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-sans text-[#261327]/65 hover:text-[#D6336C] cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>Skip</span>
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-[#FFF8FB] px-5 py-2 text-xs sm:text-sm font-sans font-semibold shadow-md hover:bg-[#b82558] active:scale-95 transition-all cursor-pointer"
                >
                  <span>
                    {currentIdx >= questions.length - 1 ? "Review" : "Next"}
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
                <h3 className="font-serif text-2xl font-medium">
                  Your Answers Review
                </h3>
                <span className="text-xs font-sans text-[#D6336C] font-semibold">
                  {initialAnswers.filter((a) => !a.skipped && a.answer !== null).length}{" "}
                  / {questions.length} answered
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
                <div className="mt-3 rounded-2xl bg-rose-50 border border-rose-300 px-4 py-2.5 text-xs text-rose-800">
                  {quizStatus.message}
                </div>
              )}

              <div className="mt-4 max-h-[38dvh] overflow-y-auto pr-1 space-y-2.5">
                {questions.map((q, idx) => {
                  const rec = answersMap.get(q.id);
                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl bg-[#FFF8FB]/70 border border-white/80 px-4 py-3 flex items-start justify-between gap-3"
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
                        className="p-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] hover:bg-[#FFB7D5]/60 shrink-0 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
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
                    className="inline-flex items-center gap-2 rounded-full bg-[#FF699E] text-white px-5 py-2.5 text-xs sm:text-sm font-sans font-semibold shadow-md hover:bg-[#D6336C] disabled:opacity-60 cursor-pointer"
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
                  onClick={onCompleteToGames}
                  className="liquid-glass-light inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs sm:text-sm font-sans font-semibold text-[#D6336C] shadow-lg hover:scale-[1.02] cursor-pointer"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Play Mini-Games ♡</span>
                </MagneticButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Quick Skip Chapter */}
      <button
        type="button"
        onClick={onCompleteToGames}
        className="text-xs font-sans text-[#261327]/65 hover:text-[#D6336C] transition-colors cursor-pointer"
      >
        Continue to Just a Little More Fun →
      </button>
    </motion.section>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import {
  Star,
  MailOpen,
  Mail,
  Download,
  Printer,
  Trash2,
  Check,
  Bell,
  Heart,
  Gamepad2,
  Sparkles,
} from "lucide-react";
import type {
  AdminGameResponse,
  AdminNotificationItem,
  AdminPersonalReply,
  AdminQuizResponse,
} from "@/components/admin/types";

function escapeCsvCell(value: string): string {
  const safe = String(value ?? "").replace(/"/g, '""');
  return `"${safe}"`;
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function printFormattedDocument(title: string, htmlBody: string) {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    body { font-family: Georgia, serif; color: #261327; padding: 32px; line-height: 1.6; }
    h1 { color: #D6336C; border-bottom: 2px solid #FFE4EF; padding-bottom: 8px; }
    .meta { color: #6b4c6e; font-size: 12px; font-family: sans-serif; margin-bottom: 20px; }
    .card { border: 1px solid #FFB7D5; border-radius: 12px; padding: 14px 18px; margin-bottom: 14px; background: #FFF8FB; }
    .label { font-family: sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #D6336C; font-weight: bold; }
    .value { margin-top: 6px; white-space: pre-wrap; }
  </style>
</head>
<body>${htmlBody}</body>
</html>`);
  doc.close();

  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    window.setTimeout(() => {
      if (iframe.parentNode) document.body.removeChild(iframe);
    }, 1000);
  }, 250);
}

function escapeHtml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ============================================================================
 * 1. QUIZ RESPONSES VIEWER
 * ============================================================================ */
export function QuizResponsesPanel({
  responses,
  onToggleFlag,
  onDelete,
}: {
  responses: AdminQuizResponse[];
  onToggleFlag: (
    target: "quiz",
    id: string,
    patch: { isRead?: boolean; isFavourite?: boolean }
  ) => Promise<void>;
  onDelete: (target: "quiz", id: string) => Promise<void>;
}) {
  const [viewMode, setViewMode] = useState<"attempts" | "by-question">("attempts");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const groupedByQuestion = useMemo(() => {
    const map = new Map<
      string,
      {
        questionId: string;
        questionText: string;
        entries: Array<{
          submissionId: string;
          submittedAt: string;
          answer: string;
        }>;
      }
    >();

    for (const sub of responses) {
      for (const ans of sub.answers) {
        const key = ans.questionId || ans.questionText;
        const formatted = ans.skipped
          ? "(Skipped)"
          : [ans.selectedOptions?.join(", "), ans.writtenAnswer]
              .filter(Boolean)
              .join(" • ") || "(No answer)";
        const bucket = map.get(key) ?? {
          questionId: ans.questionId,
          questionText: ans.questionText,
          entries: [],
        };
        bucket.entries.push({
          submissionId: sub.submissionId,
          submittedAt: sub.submittedAt,
          answer: formatted,
        });
        map.set(key, bucket);
      }
    }
    return Array.from(map.values());
  }, [responses]);

  const exportCsv = () => {
    const header = [
      "Submission ID",
      "Submitted At",
      "Favourite",
      "Question ID",
      "Question Text",
      "Selected Options",
      "Written Answer",
      "Skipped",
    ].join(",");

    const rows: string[] = [header];
    for (const sub of responses) {
      for (const ans of sub.answers) {
        rows.push(
          [
            escapeCsvCell(sub.submissionId),
            escapeCsvCell(new Date(sub.submittedAt).toLocaleString()),
            escapeCsvCell(sub.isFavourite ? "Yes" : "No"),
            escapeCsvCell(ans.questionId),
            escapeCsvCell(ans.questionText),
            escapeCsvCell((ans.selectedOptions ?? []).join("; ")),
            escapeCsvCell(ans.writtenAnswer ?? ""),
            escapeCsvCell(ans.skipped ? "Yes" : "No"),
          ].join(",")
        );
      }
    }
    downloadFile(
      `our-universe-quiz-responses-${new Date().toISOString().slice(0, 10)}.csv`,
      rows.join("\n"),
      "text/csv;charset=utf-8;"
    );
  };

  const exportSinglePdf = (sub: AdminQuizResponse) => {
    const cards = sub.answers
      .map(
        (ans, idx) => `
      <div class="card">
        <div class="label">${idx + 1}. ${escapeHtml(ans.questionText)}</div>
        <div class="value">${escapeHtml(
          ans.skipped
            ? "Skipped"
            : [ans.selectedOptions?.join(", "), ans.writtenAnswer]
                .filter(Boolean)
                .join(" • ") || "—"
        )}</div>
      </div>`
      )
      .join("");
    printFormattedDocument(
      `Quiz Submission ${sub.submissionId}`,
      `<h1>Her Love Quiz Answers ♡</h1>
       <div class="meta">Submitted: ${escapeHtml(
         new Date(sub.submittedAt).toLocaleString()
       )} • ID: ${escapeHtml(sub.submissionId)}</div>
       ${cards}`
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Her Quiz Answers
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Historical question snapshots are preserved even if you edit the quiz later.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-[#FFE4EF] p-1">
            <button
              type="button"
              onClick={() => setViewMode("attempts")}
              className={`rounded-full px-3.5 py-1 text-xs font-sans font-semibold cursor-pointer ${
                viewMode === "attempts"
                  ? "bg-[#D6336C] text-white"
                  : "text-[#261327]/75"
              }`}
            >
              Attempts ({responses.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode("by-question")}
              className={`rounded-full px-3.5 py-1 text-xs font-sans font-semibold cursor-pointer ${
                viewMode === "by-question"
                  ? "bg-[#D6336C] text-white"
                  : "text-[#261327]/75"
              }`}
            >
              By Question ({groupedByQuestion.length})
            </button>
          </div>

          {responses.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#FFB7D5] px-3.5 py-1.5 text-xs font-sans font-semibold text-[#D6336C] hover:bg-[#FFE4EF]/50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      </div>

      {responses.length === 0 ? (
        <div className="rounded-3xl bg-white/80 border border-[#FFB7D5]/60 p-10 text-center text-sm text-[#261327]/65">
          No quiz attempts submitted yet. When she submits her answers, they will appear here privately.
        </div>
      ) : viewMode === "attempts" ? (
        <div className="space-y-4">
          {responses.map((sub) => (
            <div
              key={sub.submissionId}
              className={`rounded-3xl border p-5 sm:p-6 transition-all ${
                sub.isRead
                  ? "bg-white/85 border-[#FFB7D5]/55"
                  : "bg-[#FFE4EF]/55 border-[#FF699E] shadow-md"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#FFE4EF]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-lg font-medium text-[#261327]">
                      Attempt {new Date(sub.submittedAt).toLocaleString()}
                    </span>
                    {!sub.isRead && (
                      <span className="rounded-full bg-[#D6336C] text-white px-2.5 py-0.5 text-[10px] font-sans font-semibold uppercase">
                        Unread
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-[#261327]/55">
                    {sub.submissionId}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void onToggleFlag("quiz", sub.submissionId, {
                        isFavourite: !sub.isFavourite,
                      })
                    }
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-sans cursor-pointer border ${
                      sub.isFavourite
                        ? "bg-[#E8C5A0]/35 border-[#E8C5A0] text-[#9b6a2c]"
                        : "bg-white border-[#FFB7D5]/60 text-[#261327]/70"
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        sub.isFavourite ? "fill-[#E8C5A0] text-[#b47b34]" : ""
                      }`}
                    />
                    <span>{sub.isFavourite ? "Favourited" : "Favourite"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void onToggleFlag("quiz", sub.submissionId, {
                        isRead: !sub.isRead,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-white border border-[#FFB7D5]/60 px-3 py-1 text-xs font-sans text-[#261327]/80 cursor-pointer"
                  >
                    {sub.isRead ? (
                      <Mail className="w-3.5 h-3.5" />
                    ) : (
                      <MailOpen className="w-3.5 h-3.5 text-[#D6336C]" />
                    )}
                    <span>{sub.isRead ? "Mark Unread" : "Mark Read"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => exportSinglePdf(sub)}
                    className="inline-flex items-center gap-1 rounded-full bg-white border border-[#FFB7D5]/60 px-3 py-1 text-xs font-sans text-[#D6336C] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>

                  {confirmDeleteId === sub.submissionId ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDelete("quiz", sub.submissionId);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-full bg-rose-600 text-white px-3 py-1 text-xs font-semibold cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs text-[#261327]/65 px-2 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(sub.submissionId)}
                      aria-label="Delete quiz attempt"
                      className="p-1.5 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                {sub.answers.map((ans, idx) => (
                  <div
                    key={`${sub.submissionId}-${ans.questionId}-${idx}`}
                    className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3.5"
                  >
                    <p className="text-xs font-sans font-semibold text-[#D6336C]">
                      {idx + 1}. {ans.questionText}
                    </p>
                    <p className="mt-1.5 font-serif text-sm text-[#261327] whitespace-pre-wrap">
                      {ans.skipped
                        ? "Skipped"
                        : [ans.selectedOptions?.join(", "), ans.writtenAnswer]
                            .filter(Boolean)
                            .join(" • ") || "—"}
                    </p>
                    {typeof ans.isCorrectFactual === "boolean" && (
                      <span
                        className={`mt-1.5 inline-block text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full ${
                          ans.isCorrectFactual
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {ans.isCorrectFactual ? "Matched" : "Sweet guess"}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {groupedByQuestion.map((q) => (
            <div
              key={q.questionId || q.questionText}
              className="rounded-3xl bg-white/85 border border-[#FFB7D5]/60 p-5"
            >
              <h3 className="font-serif text-lg font-medium text-[#261327]">
                {q.questionText}
              </h3>
              <div className="mt-3 space-y-2">
                {q.entries.map((e, i) => (
                  <div
                    key={`${e.submissionId}-${i}`}
                    className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <p className="text-sm text-[#261327] whitespace-pre-wrap">
                      {e.answer}
                    </p>
                    <span className="text-[11px] font-sans text-[#261327]/55 shrink-0">
                      {new Date(e.submittedAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. HER PERSONAL LETTERS INBOX ("Letters From Her")
 * ============================================================================ */
const REPLY_PROMPT_LABELS: Array<{ key: keyof AdminPersonalReply; label: string }> = [
  { key: "personalMessage", label: "Personal message for me" },
  { key: "newYearWishForMe", label: "Her New Year wish for me" },
  { key: "biggestWishForUs2027", label: "Her biggest wish for us in 2027" },
  { key: "neverToldMe", label: "Something she always wanted to tell me" },
  { key: "improveTogether", label: "Something to improve together" },
  { key: "promiseFor2027", label: "Her promise for 2027" },
  { key: "favouriteMoment2026", label: "Her favourite moment from 2026" },
  { key: "messageForFutureSelves", label: "Message for our future selves" },
];

export function HerLettersInboxPanel({
  replies,
  onToggleFlag,
  onDelete,
}: {
  replies: AdminPersonalReply[];
  onToggleFlag: (
    target: "reply",
    id: string,
    patch: { isRead?: boolean; isFavourite?: boolean }
  ) => Promise<void>;
  onDelete: (target: "reply", id: string) => Promise<void>;
}) {
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const exportLetterPdf = (reply: AdminPersonalReply) => {
    const blocks = REPLY_PROMPT_LABELS.map((item) => {
      const value = String(reply[item.key] ?? "").trim();
      return `
      <div class="card">
        <div class="label">${escapeHtml(item.label)}</div>
        <div class="value">${escapeHtml(value || "Left blank")}</div>
      </div>`;
    }).join("");

    printFormattedDocument(
      `Letter From Her (${reply.submissionId})`,
      `<h1>Letters From Her ♡</h1>
       <div class="meta">Received: ${escapeHtml(
         new Date(reply.submittedAt).toLocaleString()
       )}</div>
       ${blocks}`
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl font-medium text-[#261327]">
          Letters From Her
        </h2>
        <p className="text-xs font-sans text-[#D6336C]">
          Tap any sealed envelope to open and read the heartfelt message she sent you.
        </p>
      </div>

      {replies.length === 0 ? (
        <div className="rounded-3xl bg-white/80 border border-[#FFB7D5]/60 p-10 text-center text-sm text-[#261327]/65">
          No letters received yet. Only voluntarily sealed letters are saved here.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {replies.map((reply) => {
            const isOpen = openedId === reply.submissionId;
            return (
              <div
                key={reply.submissionId}
                className={`rounded-[28px] border transition-all overflow-hidden ${
                  reply.isRead
                    ? "bg-white/85 border-[#FFB7D5]/60"
                    : "bg-gradient-to-br from-[#FFE4EF] to-[#FFF8FB] border-[#FF699E] shadow-lg"
                }`}
              >
                {/* Envelope Header */}
                <button
                  type="button"
                  onClick={() => {
                    const nextOpen = isOpen ? null : reply.submissionId;
                    setOpenedId(nextOpen);
                    if (nextOpen && !reply.isRead) {
                      void onToggleFlag("reply", reply.submissionId, { isRead: true });
                    }
                  }}
                  className="w-full p-5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FFE4EF]/40 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF699E] to-[#D6336C] text-white flex items-center justify-center shrink-0 shadow">
                      {isOpen ? (
                        <MailOpen className="w-5 h-5" />
                      ) : (
                        <Heart className="w-5 h-5 fill-[#FFE4EF]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-lg font-medium text-[#261327] truncate">
                          {isOpen ? "Opened Letter ♡" : "Tap to Break Wax Seal"}
                        </span>
                        {!reply.isRead && (
                          <span className="rounded-full bg-[#D6336C] text-white px-2 py-0.5 text-[10px] font-sans font-semibold uppercase">
                            New
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-sans text-[#261327]/65">
                        {new Date(reply.submittedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <span className="text-xs font-sans font-semibold text-[#D6336C] shrink-0">
                    {isOpen ? "Fold" : "Open"}
                  </span>
                </button>

                {/* Unfolded Letter Body */}
                {isOpen && (
                  <div className="px-5 pb-5 pt-2 border-t border-[#FFE4EF] space-y-3 animate-[fadeIn_0.25s_ease-out]">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void onToggleFlag("reply", reply.submissionId, {
                            isFavourite: !reply.isFavourite,
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs cursor-pointer border ${
                          reply.isFavourite
                            ? "bg-[#E8C5A0]/35 border-[#E8C5A0] text-[#9b6a2c]"
                            : "bg-white border-[#FFB7D5]/60 text-[#261327]/70"
                        }`}
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            reply.isFavourite ? "fill-[#E8C5A0]" : ""
                          }`}
                        />
                        <span>{reply.isFavourite ? "Favourited" : "Favourite"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => exportLetterPdf(reply)}
                        className="inline-flex items-center gap-1 rounded-full bg-white border border-[#FFB7D5]/60 px-3 py-1 text-xs text-[#D6336C] cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Download PDF</span>
                      </button>

                      {confirmDeleteId === reply.submissionId ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDelete("reply", reply.submissionId);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-full bg-rose-600 text-white px-3 py-1 text-xs font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs text-[#261327]/65 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(reply.submissionId)}
                          aria-label="Delete letter"
                          className="p-1.5 rounded-full bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {REPLY_PROMPT_LABELS.map((item) => {
                      const val = String(reply[item.key] ?? "").trim();
                      if (!val) return null;
                      return (
                        <div
                          key={item.key}
                          className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3.5"
                        >
                          <p className="text-[11px] font-sans uppercase tracking-[0.14em] text-[#D6336C] font-semibold">
                            {item.label}
                          </p>
                          <p className="mt-1.5 font-serif text-sm text-[#261327] whitespace-pre-wrap leading-relaxed">
                            {val}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. GAME RESPONSES PANEL
 * ============================================================================ */
export function GameResponsesPanel({
  gameResponses,
}: {
  gameResponses: AdminGameResponse[];
}) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl font-medium text-[#261327]">
          Mini-Game Scores &amp; This or That Choices
        </h2>
        <p className="text-xs font-sans text-[#D6336C]">
          Real-time scores and preferences synced as she plays.
        </p>
      </div>

      {gameResponses.length === 0 ? (
        <div className="rounded-3xl bg-white/80 border border-[#FFB7D5]/60 p-10 text-center text-sm text-[#261327]/65">
          No game sessions recorded yet.
        </div>
      ) : (
        <div className="space-y-4">
          {gameResponses.map((g) => (
            <div
              key={g.submissionId}
              className="rounded-3xl bg-white/85 border border-[#FFB7D5]/60 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="w-4 h-4 text-[#D6336C]" />
                  <span className="font-serif text-base font-medium">
                    Session {g.sessionId.slice(0, 10)}
                  </span>
                </div>
                <span className="text-xs text-[#261327]/60">
                  Updated {new Date(g.submittedAt).toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3">
                  <p className="text-[11px] uppercase tracking-wider text-[#D6336C] font-semibold">
                    Catch My Heart
                  </p>
                  <p className="mt-1 font-serif text-2xl text-[#261327]">
                    {g.catchHeartHighScore} pts
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3">
                  <p className="text-[11px] uppercase tracking-wider text-[#D6336C] font-semibold">
                    Memory Match Best
                  </p>
                  <p className="mt-1 font-serif text-2xl text-[#261327]">
                    {g.memoryMatchBestMoves !== null
                      ? `${g.memoryMatchBestMoves} moves`
                      : "Not played"}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3">
                  <p className="text-[11px] uppercase tracking-wider text-[#D6336C] font-semibold">
                    Constellation Heart
                  </p>
                  <p className="mt-1 font-serif text-2xl text-[#261327]">
                    {g.connectHeartsCompleted ? "Completed ♡" : "Pending"}
                  </p>
                </div>
              </div>

              {g.thisOrThatChoices.length > 0 && (
                <div>
                  <p className="text-xs font-sans font-semibold text-[#D6336C] mb-2">
                    Her This or That Choices
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {g.thisOrThatChoices.map((c, idx) => (
                      <div
                        key={`${c.promptId}-${idx}`}
                        className="rounded-xl bg-[#FFE4EF]/45 px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-[#261327]/75">{c.promptLabel}</span>
                        <span className="font-semibold text-[#D6336C]">
                          {c.chosenOption}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. NOTIFICATIONS FEED
 * ============================================================================ */
export function NotificationsPanel({
  notifications,
  onMarkAllRead,
  onMarkOneRead,
  onNavigate,
}: {
  notifications: AdminNotificationItem[];
  onMarkAllRead: () => Promise<void>;
  onMarkOneRead: (id: string) => Promise<void>;
  onNavigate: (type: AdminNotificationItem["type"]) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Live Activity Notifications
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Auto-refreshes every 15 seconds while this dashboard is open.
          </p>
        </div>

        {notifications.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={() => void onMarkAllRead()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-1.5 text-xs font-sans font-semibold cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Mark All Read</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-3xl bg-white/80 border border-[#FFB7D5]/60 p-10 text-center text-sm text-[#261327]/65">
          No activity notifications yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                n.isRead
                  ? "bg-white/80 border-[#FFB7D5]/50"
                  : "bg-[#FFE4EF]/65 border-[#FF699E] shadow-sm"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[#FFF8FB] border border-[#FFB7D5] flex items-center justify-center text-[#D6336C] shrink-0">
                  {n.type === "letter" ? (
                    <Heart className="w-4 h-4 fill-[#FF699E]" />
                  ) : n.type === "wish" ? (
                    <Sparkles className="w-4 h-4" />
                  ) : (
                    <Bell className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-sans font-semibold text-[#261327]">
                      {n.title}
                    </p>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-[#D6336C]" />
                    )}
                  </div>
                  <p className="text-xs text-[#261327]/75 mt-0.5">{n.summary}</p>
                  <p className="text-[11px] text-[#261327]/50 mt-1">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => void onMarkOneRead(n.id)}
                    className="rounded-full bg-white border border-[#FFB7D5] px-3 py-1 text-xs font-sans text-[#261327]/80 cursor-pointer"
                  >
                    Mark Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate(n.type)}
                  className="rounded-full bg-[#D6336C] text-white px-3.5 py-1 text-xs font-sans font-semibold cursor-pointer"
                >
                  View
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

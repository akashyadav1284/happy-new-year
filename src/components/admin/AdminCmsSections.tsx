"use client";

import React, { useState } from "react";
import {
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  Image as ImageIcon,
  Music,
  Eye,
  EyeOff,
  Star,
  BookOpen,
  ExternalLink,
  KeyRound,
  Lock,
} from "lucide-react";
import type {
  AdminBucketListItem,
  AdminGiftMessage,
  AdminLoveLetter,
  AdminMemoryItem,
  AdminOpenWhenLetter,
  AdminQuizQuestion,
  AdminScratchCard,
  AdminWebsiteSettings,
  AdminWishItem,
} from "@/components/admin/types";
import { resolveAdminAssetPreview } from "@/components/admin/types";

type AssetPickerRequest = {
  filterKind: "image" | "audio" | "video" | "all";
  title: string;
  currentPath?: string;
  onSelect: (path: string) => void;
};

/* ============================================================================
 * 1. WEBSITE SETTINGS & CONTENT EDITOR
 * ============================================================================ */
export function SettingsEditorPanel({
  settings,
  saving,
  onOpenAssetPicker,
  onSave,
}: {
  settings: AdminWebsiteSettings;
  saving: boolean;
  onOpenAssetPicker: (req: AssetPickerRequest) => void;
  onSave: (next: AdminWebsiteSettings & { publish?: boolean }) => Promise<void>;
}) {
  const [draft, setDraft] = useState<AdminWebsiteSettings>(settings);
  const [quotesText, setQuotesText] = useState(
    (settings.romanticQuotes ?? []).join("\n")
  );
  const [linesText, setLinesText] = useState(
    (settings.newYearCelebrationLines ?? []).join("\n")
  );

  const buildPayload = (publish: boolean) => ({
    ...draft,
    romanticQuotes: quotesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    newYearCelebrationLines: linesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    publish,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Website Settings &amp; Romantic Copy
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Supports English, Hindi, Hinglish, emojis, and multi-line copy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#FFB7D5] px-4 py-2 text-xs font-sans font-semibold text-[#D6336C]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Live Preview</span>
          </a>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(buildPayload(false))}
            className="rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-2 text-xs font-sans font-semibold cursor-pointer disabled:opacity-50"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(buildPayload(true))}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-sans font-semibold shadow-md hover:bg-[#b82558] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Publish Changes"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-3xl bg-white/85 border border-[#FFB7D5]/60 p-5 sm:p-6">
        <FieldInput
          label="Girlfriend's Name"
          value={draft.girlfriendName}
          onChange={(girlfriendName) => setDraft({ ...draft, girlfriendName })}
        />
        <FieldInput
          label="Your Name"
          value={draft.authorName}
          onChange={(authorName) => setDraft({ ...draft, authorName })}
        />
        <FieldInput
          label="Website Title"
          value={draft.siteTitle}
          onChange={(siteTitle) => setDraft({ ...draft, siteTitle })}
        />
        <FieldInput
          label="Relationship Start Date"
          value={draft.relationshipStartDate}
          onChange={(relationshipStartDate) =>
            setDraft({ ...draft, relationshipStartDate })
          }
          placeholder="e.g. 2024-05-14"
        />
        <FieldInput
          label="Unlock Greeting Prefix"
          value={draft.welcomeGreeting}
          onChange={(welcomeGreeting) =>
            setDraft({ ...draft, welcomeGreeting })
          }
        />
        <FieldInput
          label="Unlock Subtitle"
          value={draft.welcomeSubtitle}
          onChange={(welcomeSubtitle) =>
            setDraft({ ...draft, welcomeSubtitle })
          }
        />
        <FieldInput
          label="2026 Pre-Midnight Quote"
          value={draft.newYearQuote}
          onChange={(newYearQuote) => setDraft({ ...draft, newYearQuote })}
        />
        <FieldInput
          label="2027 Celebration Heading"
          value={draft.newYearCelebrationHeading}
          onChange={(newYearCelebrationHeading) =>
            setDraft({ ...draft, newYearCelebrationHeading })
          }
        />
        <FieldInput
          label="Hero Title"
          value={draft.heroTitle}
          onChange={(heroTitle) => setDraft({ ...draft, heroTitle })}
        />
        <FieldInput
          label="Final Celebration Message"
          value={draft.finalCelebrationMessage}
          onChange={(finalCelebrationMessage) =>
            setDraft({ ...draft, finalCelebrationMessage })
          }
        />

        <div className="md:col-span-2">
          <FieldTextarea
            label="Hero Subtitle"
            rows={2}
            value={draft.heroSubtitle}
            onChange={(heroSubtitle) => setDraft({ ...draft, heroSubtitle })}
          />
        </div>

        <div>
          <FieldTextarea
            label="2027 Celebration Lines (one per line)"
            rows={4}
            value={linesText}
            onChange={setLinesText}
          />
        </div>

        <div>
          <FieldTextarea
            label="Romantic Quotes (one per line)"
            rows={4}
            value={quotesText}
            onChange={setQuotesText}
          />
        </div>
      </div>

      {/* Chapter Headings & Mini-Game Messages */}
      <div className="rounded-3xl bg-white/85 border border-[#FFB7D5]/60 p-5 sm:p-6 space-y-4">
        <h3 className="font-serif text-lg font-medium text-[#261327]">
          Chapter Headings &amp; Mini-Game Messages
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldInput
            label="Story Transition Heading"
            value={draft.chapterHeadings?.storyTransitionHeading ?? ""}
            onChange={(val) =>
              setDraft({
                ...draft,
                chapterHeadings: {
                  ...draft.chapterHeadings,
                  storyTransitionHeading: val,
                },
              })
            }
          />
          <FieldInput
            label="Book Cover Title"
            value={draft.chapterHeadings?.bookCoverTitle ?? ""}
            onChange={(val) =>
              setDraft({
                ...draft,
                chapterHeadings: {
                  ...draft.chapterHeadings,
                  bookCoverTitle: val,
                },
              })
            }
          />
          <FieldInput
            label="Catch My Heart Win Message"
            value={draft.gameMessages?.catchHeartWin ?? ""}
            onChange={(val) =>
              setDraft({
                ...draft,
                gameMessages: { ...draft.gameMessages, catchHeartWin: val },
              })
            }
          />
          <FieldInput
            label="Memory Match Win Message"
            value={draft.gameMessages?.memoryMatchWin ?? ""}
            onChange={(val) =>
              setDraft({
                ...draft,
                gameMessages: { ...draft.gameMessages, memoryMatchWin: val },
              })
            }
          />
        </div>
      </div>

      {/* Phase 5 — Grand Finale, Midnight Surprise & Digital Love Certificate */}
      <div className="rounded-3xl bg-white/85 border border-[#FFB7D5]/60 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-lg font-medium text-[#261327]">
            Grand Finale, Midnight Surprise &amp; Certificate
          </h3>
          <label className="inline-flex items-center gap-2 rounded-full bg-[#FFE4EF] px-3.5 py-1.5 text-xs font-sans font-semibold text-[#D6336C] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(draft.adminPreviewMidnight)}
              onChange={(e) =>
                setDraft({ ...draft, adminPreviewMidnight: e.target.checked })
              }
              className="accent-[#D6336C]"
            />
            <span>Admin Preview: Unlock Midnight Surprise Now</span>
          </label>
        </div>

        <FieldTextarea
          label="Final Romantic Letter (Grand Finale Fullscreen Message)"
          rows={8}
          value={draft.finaleFinalMessage ?? ""}
          onChange={(finaleFinalMessage) =>
            setDraft({ ...draft, finaleFinalMessage })
          }
        />

        <FieldTextarea
          label="1 Jan 2027 Midnight Surprise Secret Message"
          rows={3}
          value={draft.midnightSurpriseMessage ?? ""}
          onChange={(midnightSurpriseMessage) =>
            setDraft({ ...draft, midnightSurpriseMessage })
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3.5 space-y-2">
            <p className="text-[11px] font-sans uppercase tracking-wider text-[#D6336C] font-semibold">
              Midnight Surprise Photograph
            </p>
            <p className="text-xs font-mono text-[#261327]/70 truncate">
              {draft.midnightSurprisePhotoPath || "First gallery photo (default)"}
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenAssetPicker({
                  filterKind: "image",
                  title: "Select Midnight Surprise Photo",
                  currentPath: draft.midnightSurprisePhotoPath,
                  onSelect: (midnightSurprisePhotoPath) =>
                    setDraft({ ...draft, midnightSurprisePhotoPath }),
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Pick Local Photo</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3.5 space-y-2">
            <p className="text-[11px] font-sans uppercase tracking-wider text-[#D6336C] font-semibold">
              Love Certificate Photograph
            </p>
            <p className="text-xs font-mono text-[#261327]/70 truncate">
              {draft.certificatePhotoPath || "First gallery photo (default)"}
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenAssetPicker({
                  filterKind: "image",
                  title: "Select Love Certificate Photo",
                  currentPath: draft.certificatePhotoPath,
                  onSelect: (certificatePhotoPath) =>
                    setDraft({ ...draft, certificatePhotoPath }),
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Pick Local Photo</span>
            </button>
          </div>
        </div>

        <FieldInput
          label="Love Certificate Quote"
          value={draft.certificateQuote ?? ""}
          onChange={(certificateQuote) =>
            setDraft({ ...draft, certificateQuote })
          }
        />
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. LOCAL PHOTO MANAGER & MEMORY BOOK MANAGER
 * ============================================================================ */
export function MemoriesManagerPanel({
  mode,
  memories,
  saving,
  onOpenAssetPicker,
  onSave,
}: {
  mode: "photos" | "book";
  memories: AdminMemoryItem[];
  saving: boolean;
  onOpenAssetPicker: (req: AssetPickerRequest) => void;
  onSave: (next: AdminMemoryItem[]) => Promise<void>;
}) {
  const [items, setItems] = useState<AdminMemoryItem[]>(
    [...memories].sort((a, b) => a.order - b.order)
  );

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setItems(copy.map((m, idx) => ({ ...m, order: idx + 1 })));
  };

  const updateItem = (idx: number, patch: Partial<AdminMemoryItem>) => {
    setItems((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, ...patch } : m))
    );
  };

  const addMemory = () => {
    const nextIdx = items.length + 1;
    setItems((prev) => [
      ...prev,
      {
        id: `memory-${Date.now()}`,
        assetPath: "/memories/memory-1.svg",
        title: `Sweet Memory #${nextIdx}`,
        date: "2026",
        caption: "A moment worth keeping forever",
        description: "",
        quote: "",
        hiddenMessage: "",
        aspectRatio: 1,
        order: nextIdx,
        isFeatured: false,
        scrapbookPage: nextIdx,
        enabled: true,
      },
    ]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            {mode === "photos" ? "Local Photo Manager" : "Memory Book Manager"}
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            {mode === "photos"
              ? "Assign photos from assets/photos/ or assets/memories/, reorder, feature, and write captions."
              : "Organise scrapbook page order, captions, and hidden messages inside The Book of Us."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addMemory}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-2 text-xs font-sans font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Memory Slot</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(items)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-sans font-semibold shadow-md cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Save Memories"}</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {items.map((item, idx) => {
          const previewSrc = resolveAdminAssetPreview(item.assetPath);
          return (
            <div
              key={item.id}
              className={`rounded-3xl border p-4 sm:p-5 flex flex-col lg:flex-row gap-4 transition-all ${
                item.enabled
                  ? "bg-white/90 border-[#FFB7D5]/65"
                  : "bg-zinc-100/75 border-zinc-300 opacity-75"
              }`}
            >
              {/* Thumbnail + Asset Picker */}
              <div className="w-full lg:w-44 shrink-0 flex flex-col gap-2">
                <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#FFE4EF]/45 border border-[#FFB7D5]/50 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewSrc}
                    alt={item.title}
                    className="w-full h-full object-contain"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenAssetPicker({
                      filterKind: "image",
                      title: `Choose Photo for "${item.title}"`,
                      currentPath: item.assetPath,
                      onSelect: (assetPath) => updateItem(idx, { assetPath }),
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-3 py-1.5 text-xs font-sans font-semibold cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Choose Local Asset</span>
                </button>
                <p className="text-[10px] font-mono text-[#261327]/60 truncate text-center">
                  {item.assetPath}
                </p>
              </div>

              {/* Fields */}
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="Title"
                  value={item.title}
                  onChange={(title) => updateItem(idx, { title })}
                />
                <FieldInput
                  label="Date"
                  value={item.date}
                  onChange={(date) => updateItem(idx, { date })}
                />
                <FieldInput
                  label="Polaroid Caption"
                  value={item.caption}
                  onChange={(caption) => updateItem(idx, { caption })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <FieldInput
                    label="Scrapbook Page #"
                    type="number"
                    value={String(item.scrapbookPage)}
                    onChange={(v) =>
                      updateItem(idx, {
                        scrapbookPage: Number.parseInt(v, 10) || idx + 1,
                      })
                    }
                  />
                  <FieldInput
                    label="Aspect Ratio"
                    type="number"
                    value={String(item.aspectRatio)}
                    onChange={(v) =>
                      updateItem(idx, {
                        aspectRatio: Number.parseFloat(v) || 1,
                      })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <FieldTextarea
                    label="Personal Description"
                    rows={2}
                    value={item.description}
                    onChange={(description) => updateItem(idx, { description })}
                  />
                </div>
                <FieldInput
                  label="Romantic Quote"
                  value={item.quote}
                  onChange={(quote) => updateItem(idx, { quote })}
                />
                <FieldInput
                  label="Hidden Whisper Message"
                  value={item.hiddenMessage}
                  onChange={(hiddenMessage) =>
                    updateItem(idx, { hiddenMessage })
                  }
                />
              </div>

              {/* Row Controls */}
              <div className="flex lg:flex-col items-center justify-between gap-2 border-t lg:border-t-0 lg:border-l border-[#FFE4EF] pt-3 lg:pt-0 lg:pl-3">
                <div className="flex lg:flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label="Move memory up"
                    className="p-2 rounded-full bg-[#FFF8FB] border border-[#FFB7D5] text-[#261327] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label="Move memory down"
                    className="p-2 rounded-full bg-[#FFF8FB] border border-[#FFB7D5] text-[#261327] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex lg:flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateItem(idx, { isFeatured: !item.isFeatured })
                    }
                    title="Toggle Featured"
                    className={`p-2 rounded-full border cursor-pointer ${
                      item.isFeatured
                        ? "bg-[#E8C5A0]/35 border-[#E8C5A0] text-[#9b6a2c]"
                        : "bg-white border-[#FFB7D5] text-[#261327]/50"
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        item.isFeatured ? "fill-[#E8C5A0]" : ""
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => updateItem(idx, { enabled: !item.enabled })}
                    title={item.enabled ? "Disable memory" : "Enable memory"}
                    className={`p-2 rounded-full border cursor-pointer ${
                      item.enabled
                        ? "bg-white border-[#FFB7D5] text-[#D6336C]"
                        : "bg-zinc-200 border-zinc-300 text-zinc-600"
                    }`}
                  >
                    {item.enabled ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Remove memory"
                    className="p-2 rounded-full bg-rose-50 text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. LOVE LETTER EDITOR
 * ============================================================================ */
export function LoveLetterEditorPanel({
  loveLetter,
  saving,
  onSave,
}: {
  loveLetter: AdminLoveLetter;
  saving: boolean;
  onSave: (next: AdminLoveLetter) => Promise<void>;
}) {
  const [draft, setDraft] = useState<AdminLoveLetter>(loveLetter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Main Love Letter Editor
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Unlimited length with paragraphs, Hindi/Hinglish, and emojis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave({ ...draft, isDraft: true })}
            className="rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-2 text-xs font-sans font-semibold cursor-pointer"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave({ ...draft, isDraft: false })}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-sans font-semibold shadow-md cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Publishing..." : "Publish Letter"}</span>
          </button>
        </div>
      </div>

      <div className="rounded-3xl bg-white/90 border border-[#FFB7D5]/65 p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FieldInput
            label="Chapter Heading"
            value={draft.chapterTitle}
            onChange={(chapterTitle) => setDraft({ ...draft, chapterTitle })}
          />
          <FieldInput
            label="Envelope Prompt"
            value={draft.envelopePrompt}
            onChange={(envelopePrompt) =>
              setDraft({ ...draft, envelopePrompt })
            }
          />
        </div>

        <FieldTextarea
          label="Full Love Letter Body"
          rows={11}
          value={draft.body}
          onChange={(body) => setDraft({ ...draft, body })}
        />

        <FieldInput
          label="Handwritten Signature"
          value={draft.signature}
          onChange={(signature) => setDraft({ ...draft, signature })}
        />
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. MUSIC MANAGER
 * ============================================================================ */
export function MusicManagerPanel({
  musicSettings,
  saving,
  onOpenAssetPicker,
  onSave,
}: {
  musicSettings: AdminWebsiteSettings["musicSettings"];
  saving: boolean;
  onOpenAssetPicker: (req: AssetPickerRequest) => void;
  onSave: (next: AdminWebsiteSettings["musicSettings"]) => Promise<void>;
}) {
  const [draft, setDraft] = useState(musicSettings);
  const songPreviewUrl = resolveAdminAssetPreview(draft.selectedAssetPath);
  const coverPreviewUrl = resolveAdminAssetPreview(draft.coverAssetPath);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Romantic Music Manager
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Select songs inside <code className="font-mono">assets/music/</code>{" "}
            and cover art from <code className="font-mono">assets/covers/</code>.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void onSave(draft)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-sans font-semibold shadow-md cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Saving..." : "Save Music Settings"}</span>
        </button>
      </div>

      <div className="rounded-3xl bg-white/90 border border-[#FFB7D5]/65 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-6">
          <label className="inline-flex items-center gap-2 text-sm font-sans font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) =>
                setDraft({ ...draft, enabled: e.target.checked })
              }
              className="accent-[#D6336C] w-4 h-4"
            />
            <span>Enable Background Music Player</span>
          </label>

          <label className="inline-flex items-center gap-2 text-sm font-sans font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={draft.loop}
              onChange={(e) => setDraft({ ...draft, loop: e.target.checked })}
              className="accent-[#D6336C] w-4 h-4"
            />
            <span>Loop Track Continuously</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FieldInput
            label="Song Title"
            value={draft.title}
            onChange={(title) => setDraft({ ...draft, title })}
          />
          <FieldInput
            label="Artist Name"
            value={draft.artist}
            onChange={(artist) => setDraft({ ...draft, artist })}
          />
        </div>

        {/* Song File Picker & Audio Preview */}
        <div className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-sans font-semibold text-[#D6336C]">
                Background Audio Track
              </p>
              <p className="text-xs font-mono text-[#261327]/70 mt-0.5">
                {draft.selectedAssetPath || "No audio asset selected yet"}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenAssetPicker({
                  filterKind: "audio",
                  title: "Select Song from assets/music/",
                  currentPath: draft.selectedAssetPath,
                  onSelect: (selectedAssetPath) =>
                    setDraft({ ...draft, selectedAssetPath }),
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-1.5 text-xs font-sans font-semibold cursor-pointer"
            >
              <Music className="w-3.5 h-3.5" />
              <span>Pick Local Song</span>
            </button>
          </div>

          {songPreviewUrl && songPreviewUrl.startsWith("/api/media/") && (
            <audio controls src={songPreviewUrl} className="w-full h-10" />
          )}
        </div>

        {/* Cover Art & Volume */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-4 flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#FFE4EF] overflow-hidden flex items-center justify-center shrink-0">
              {coverPreviewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={coverPreviewUrl}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Music className="w-6 h-6 text-[#D6336C]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-sans font-semibold text-[#D6336C]">
                Cover Artwork
              </p>
              <p className="text-[11px] font-mono text-[#261327]/65 truncate">
                {draft.coverAssetPath || "Default vinyl rose"}
              </p>
              <button
                type="button"
                onClick={() =>
                  onOpenAssetPicker({
                    filterKind: "image",
                    title: "Select Cover Artwork",
                    currentPath: draft.coverAssetPath,
                    onSelect: (coverAssetPath) =>
                      setDraft({ ...draft, coverAssetPath }),
                  })
                }
                className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#FFE4EF] text-[#D6336C] px-3 py-1 text-[11px] font-semibold cursor-pointer"
              >
                <ImageIcon className="w-3 h-3" />
                <span>Choose Cover</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-4 flex flex-col justify-center">
            <label className="text-xs font-sans font-semibold text-[#D6336C] flex justify-between">
              <span>Default Volume</span>
              <span>{Math.round(draft.volume * 100)}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={draft.volume}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  volume: Number.parseFloat(e.target.value),
                })
              }
              className="mt-3 w-full accent-[#D6336C] cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. CUSTOM QUIZ BUILDER
 * ============================================================================ */
const QUIZ_TYPES = [
  { value: "short_text", label: "Short Answer" },
  { value: "long_paragraph", label: "Long Paragraph" },
  { value: "single_choice", label: "Single Choice" },
  { value: "multiple_choice", label: "Multiple Choice" },
  { value: "multiple_selection", label: "Multiple Selection" },
  { value: "yes_no", label: "Yes / No" },
  { value: "rating_1_to_10", label: "Rating Scale (1–10)" },
  { value: "emoji_selection", label: "Emoji Selection" },
  { value: "photo_based", label: "Photo-Based Question" },
  { value: "this_or_that", label: "This or That" },
  { value: "fill_in_blanks", label: "Fill in the Blanks" },
];

export function QuizBuilderPanel({
  questions,
  saving,
  onOpenAssetPicker,
  onSave,
}: {
  questions: AdminQuizQuestion[];
  saving: boolean;
  onOpenAssetPicker: (req: AssetPickerRequest) => void;
  onSave: (next: AdminQuizQuestion[]) => Promise<void>;
}) {
  const [items, setItems] = useState<AdminQuizQuestion[]>(
    [...questions].sort((a, b) => a.order - b.order)
  );

  const updateQuestion = (idx: number, patch: Partial<AdminQuizQuestion>) => {
    setItems((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    );
  };

  const moveQuestion = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    setItems(copy.map((q, i) => ({ ...q, order: i + 1 })));
  };

  const addQuestion = () => {
    const n = items.length + 1;
    setItems((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}`,
        order: n,
        type: "short_text",
        prompt: "New question for my love...",
        hint: "",
        options: [
          { id: "opt-1", label: "Option A", emoji: "💖" },
          { id: "opt-2", label: "Option B", emoji: "✨" },
        ],
        photoAssetPath: "",
        blankParts: [],
        blankCount: 3,
        pair: [
          { id: "p-1", label: "First Choice", emoji: "🌙" },
          { id: "p-2", label: "Second Choice", emoji: "☀️" },
        ],
        isFactual: false,
        correctAnswer: null,
        reactionNote: "Every word from you is precious ♡",
        enabled: true,
      },
    ]);
  };

  const duplicateQuestion = (idx: number) => {
    const src = items[idx];
    const copy = {
      ...src,
      id: `q-${Date.now()}`,
      prompt: `${src.prompt} (Copy)`,
    };
    const next = [...items];
    next.splice(idx + 1, 0, copy);
    setItems(next.map((q, i) => ({ ...q, order: i + 1 })));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Custom Quiz Builder ({items.filter((q) => q.enabled).length} active)
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Create unlimited custom questions of any type and reorder freely.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addQuestion}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-2 text-xs font-sans font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Question</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(items)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-sans font-semibold shadow-md cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Publishing..." : "Publish Quiz"}</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {items.map((q, idx) => {
          const needsOptions =
            q.type === "multiple_choice" ||
            q.type === "single_choice" ||
            q.type === "multiple_selection" ||
            q.type === "emoji_selection" ||
            q.type === "photo_based";

          return (
            <div
              key={q.id}
              className={`rounded-3xl border p-5 space-y-3.5 ${
                q.enabled
                  ? "bg-white/90 border-[#FFB7D5]/65"
                  : "bg-zinc-100 border-zinc-300 opacity-70"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-sans font-bold text-[#D6336C]">
                  Question #{idx + 1}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveQuestion(idx, -1)}
                    className="p-1.5 rounded-full bg-[#FFF8FB] border border-[#FFB7D5] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => moveQuestion(idx, 1)}
                    className="p-1.5 rounded-full bg-[#FFF8FB] border border-[#FFB7D5] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateQuestion(idx)}
                    title="Duplicate question"
                    className="p-1.5 rounded-full bg-[#FFF8FB] border border-[#FFB7D5] text-[#D6336C] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateQuestion(idx, { enabled: !q.enabled })}
                    title={q.enabled ? "Disable question" : "Enable question"}
                    className="p-1.5 rounded-full bg-[#FFF8FB] border border-[#FFB7D5] text-[#D6336C] cursor-pointer"
                  >
                    {q.enabled ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-1.5 rounded-full bg-rose-50 text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#D6336C] font-semibold mb-1">
                    Question Type
                  </label>
                  <select
                    value={q.type}
                    onChange={(e) =>
                      updateQuestion(idx, { type: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#FFB7D5] bg-white px-3 py-2 text-xs text-[#261327]"
                  >
                    {QUIZ_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <FieldInput
                    label="Question Prompt"
                    value={q.prompt}
                    onChange={(prompt) => updateQuestion(idx, { prompt })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="Subtitle Hint (optional)"
                  value={q.hint}
                  onChange={(hint) => updateQuestion(idx, { hint })}
                />
                <FieldInput
                  label="Reaction Note After Answer"
                  value={q.reactionNote}
                  onChange={(reactionNote) =>
                    updateQuestion(idx, { reactionNote })
                  }
                />
              </div>

              {/* Photo Attachment for photo_based */}
              {q.type === "photo_based" && (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAssetPicker({
                        filterKind: "image",
                        title: `Pick Photo for Question #${idx + 1}`,
                        currentPath: q.photoAssetPath,
                        onSelect: (photoAssetPath) =>
                          updateQuestion(idx, { photoAssetPath }),
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Pick Photo Asset</span>
                  </button>
                  <span className="text-xs font-mono text-[#261327]/70 truncate">
                    {q.photoAssetPath || "No photo selected"}
                  </span>
                </div>
              )}

              {/* Options Editor */}
              {needsOptions && (
                <div className="rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-sans font-semibold uppercase text-[#D6336C]">
                      Custom Options
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQuestion(idx, {
                          options: [
                            ...q.options,
                            {
                              id: `opt-${Date.now()}`,
                              label: "New Option",
                              emoji: "💗",
                            },
                          ],
                        })
                      }
                      className="text-xs font-semibold text-[#D6336C] cursor-pointer"
                    >
                      + Add Option
                    </button>
                  </div>
                  <div className="space-y-2">
                    {q.options.map((opt, oIdx) => (
                      <div key={opt.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt.emoji ?? ""}
                          onChange={(e) => {
                            const nextOpts = q.options.map((o, oi) =>
                              oi === oIdx ? { ...o, emoji: e.target.value } : o
                            );
                            updateQuestion(idx, { options: nextOpts });
                          }}
                          placeholder="💗"
                          className="w-12 rounded-xl border border-[#FFB7D5] bg-white px-2 py-1.5 text-xs text-center"
                        />
                        <input
                          type="text"
                          value={opt.label}
                          onChange={(e) => {
                            const nextOpts = q.options.map((o, oi) =>
                              oi === oIdx ? { ...o, label: e.target.value } : o
                            );
                            updateQuestion(idx, { options: nextOpts });
                          }}
                          className="flex-1 rounded-xl border border-[#FFB7D5] bg-white px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateQuestion(idx, {
                              options: q.options.filter((_, oi) => oi !== oIdx),
                            })
                          }
                          className="text-rose-500 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* This or That Pair */}
              {q.type === "this_or_that" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3.5">
                  {[0, 1].map((pIdx) => {
                    const pairItem = q.pair[pIdx] ?? {
                      id: `pair-${pIdx + 1}`,
                      label: "",
                      emoji: "💕",
                    };
                    return (
                      <FieldInput
                        key={pairItem.id}
                        label={`Choice ${pIdx + 1}`}
                        value={pairItem.label}
                        onChange={(label) => {
                          const nextPair = [...(q.pair ?? [])];
                          nextPair[pIdx] = { ...pairItem, label };
                          updateQuestion(idx, { pair: nextPair });
                        }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Optional Factual Correct Answer */}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-sans cursor-pointer">
                  <input
                    type="checkbox"
                    checked={q.isFactual}
                    onChange={(e) =>
                      updateQuestion(idx, { isFactual: e.target.checked })
                    }
                    className="accent-[#D6336C]"
                  />
                  <span>Has factual correct answer</span>
                </label>

                {q.isFactual && (
                  <input
                    type="text"
                    value={
                      typeof q.correctAnswer === "string"
                        ? q.correctAnswer
                        : Array.isArray(q.correctAnswer)
                        ? q.correctAnswer.join(", ")
                        : ""
                    }
                    onChange={(e) =>
                      updateQuestion(idx, { correctAnswer: e.target.value })
                    }
                    placeholder="Expected answer or option ID"
                    className="flex-1 min-w-[200px] rounded-xl border border-[#FFB7D5] bg-white px-3 py-1.5 text-xs"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. WISHES, SCRATCH CARDS, OPEN WHEN, GIFTS, BUCKET LIST
 * ============================================================================ */
export function WishesManagerPanel({
  wishes,
  saving,
  onSave,
}: {
  wishes: AdminWishItem[];
  saving: boolean;
  onSave: (next: AdminWishItem[]) => Promise<void>;
}) {
  const [items, setItems] = useState<AdminWishItem[]>(wishes);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Wishing Garden ({items.length} wishes)
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Edit the 27 wishes or add unlimited custom wishes. Wishes planted by her are also listed.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              setItems((prev) => [
                ...prev,
                {
                  id: `wish-${Date.now()}`,
                  number: prev.length + 1,
                  text: "May every sunrise bring you closer to joy.",
                  enabled: true,
                  submittedByGuest: false,
                },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Wish</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(items)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Save Wishes"}</span>
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((w, idx) => (
          <div
            key={w.id}
            className="rounded-2xl bg-white/90 border border-[#FFB7D5]/60 p-3 flex items-center gap-3"
          >
            <span className="text-xs font-bold text-[#D6336C] w-8 text-center shrink-0">
              #{idx + 1}
            </span>
            <input
              type="text"
              value={w.text}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((x, i) =>
                    i === idx ? { ...x, text: e.target.value } : x
                  )
                )
              }
              className="flex-1 rounded-xl border border-[#FFE4EF] bg-[#FFF8FB] px-3 py-2 text-sm text-[#261327]"
            />
            {w.submittedByGuest && (
              <span className="rounded-full bg-[#FFE4EF] text-[#D6336C] px-2.5 py-0.5 text-[10px] font-semibold shrink-0">
                From Her ♡
              </span>
            )}
            <button
              type="button"
              onClick={() =>
                setItems((prev) => prev.filter((_, i) => i !== idx))
              }
              className="p-2 rounded-full bg-rose-50 text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ScratchCardsManagerPanel({
  cards,
  saving,
  onSave,
}: {
  cards: AdminScratchCard[];
  saving: boolean;
  onSave: (next: AdminScratchCard[]) => Promise<void>;
}) {
  const [items, setItems] = useState<AdminScratchCard[]>(cards);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Scratch Card Rewards
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Confirm or customize your promises before sharing the experience.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              setItems((prev) => [
                ...prev,
                {
                  id: `reward-${Date.now()}`,
                  order: prev.length + 1,
                  title: "One surprise ice-cream date",
                  subtitle: "Redeemable whenever you want ♡",
                  emoji: "🍨",
                  enabled: true,
                },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Reward</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(items)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Save Cards"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {items.map((c, idx) => (
          <div
            key={c.id}
            className="rounded-3xl bg-white/90 border border-[#FFB7D5]/65 p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={c.emoji}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x, i) =>
                      i === idx ? { ...x, emoji: e.target.value } : x
                    )
                  )
                }
                className="w-12 rounded-xl border border-[#FFB7D5] px-2 py-1 text-center"
              />
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => prev.filter((_, i) => i !== idx))
                }
                className="p-1.5 rounded-full bg-rose-50 text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <FieldInput
              label="Reward Promise"
              value={c.title}
              onChange={(title) =>
                setItems((prev) =>
                  prev.map((x, i) => (i === idx ? { ...x, title } : x))
                )
              }
            />
            <FieldInput
              label="Sweet Note"
              value={c.subtitle}
              onChange={(subtitle) =>
                setItems((prev) =>
                  prev.map((x, i) => (i === idx ? { ...x, subtitle } : x))
                )
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function OpenWhenManagerPanel({
  letters,
  saving,
  onSave,
}: {
  letters: AdminOpenWhenLetter[];
  saving: boolean;
  onSave: (next: AdminOpenWhenLetter[]) => Promise<void>;
}) {
  const [items, setItems] = useState<AdminOpenWhenLetter[]>(letters);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Open When Letters
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Personalize every envelope message and signature.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void onSave(items)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-semibold cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Saving..." : "Save Envelopes"}</span>
        </button>
      </div>

      <div className="space-y-4">
        {items.map((letter, idx) => (
          <div
            key={letter.id}
            className="rounded-3xl bg-white/90 border border-[#FFB7D5]/65 p-5 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FieldInput
                label="Envelope Title"
                value={letter.title}
                onChange={(title) =>
                  setItems((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, title } : x))
                  )
                }
              />
              <FieldInput
                label="Tag"
                value={letter.promptTag}
                onChange={(promptTag) =>
                  setItems((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, promptTag } : x))
                  )
                }
              />
              <FieldInput
                label="Signature"
                value={letter.signature}
                onChange={(signature) =>
                  setItems((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, signature } : x))
                  )
                }
              />
            </div>

            <FieldTextarea
              label="Letter Message"
              rows={3}
              value={letter.body}
              onChange={(body) =>
                setItems((prev) =>
                  prev.map((x, i) => (i === idx ? { ...x, body } : x))
                )
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function GiftsManagerPanel({
  giftMessage,
  saving,
  onOpenAssetPicker,
  onSave,
}: {
  giftMessage: AdminGiftMessage;
  saving: boolean;
  onOpenAssetPicker: (req: AssetPickerRequest) => void;
  onSave: (next: AdminGiftMessage) => Promise<void>;
}) {
  const [draft, setDraft] = useState<AdminGiftMessage>(giftMessage);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Virtual Gift Box &amp; Reasons Why I Love You
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Edit the gift quote, rose reasons, and optional surprise photo from assets/gifts/.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void onSave(draft)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-semibold cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Saving..." : "Save Gift Box"}</span>
        </button>
      </div>

      <div className="rounded-3xl bg-white/90 border border-[#FFB7D5]/65 p-5 space-y-4">
        <FieldTextarea
          label="Virtual Gift Reveal Quote"
          rows={3}
          value={draft.quote}
          onChange={(quote) => setDraft({ ...draft, quote })}
        />

        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3">
          <button
            type="button"
            onClick={() =>
              onOpenAssetPicker({
                filterKind: "image",
                title: "Pick Gift Asset from assets/gifts/",
                currentPath: draft.giftImageAssetPath,
                onSelect: (giftImageAssetPath) =>
                  setDraft({ ...draft, giftImageAssetPath }),
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Choose Gift Artwork</span>
          </button>
          <span className="text-xs font-mono text-[#261327]/70 truncate">
            {draft.giftImageAssetPath || "3D Rose Bouquet (default)"}
          </span>
        </div>

        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-sans font-semibold uppercase tracking-wider text-[#D6336C]">
              Interactive Rose Reasons ({draft.roses.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  roses: [
                    ...draft.roses,
                    {
                      id: `rose-${Date.now()}`,
                      label: `Rose ${draft.roses.length + 1}`,
                      reason: "A reason I adore you...",
                    },
                  ],
                })
              }
              className="text-xs font-semibold text-[#D6336C] cursor-pointer"
            >
              + Add Rose Reason
            </button>
          </div>

          {draft.roses.map((r, idx) => (
            <div
              key={r.id}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-2xl bg-[#FFF8FB] border border-[#FFE4EF] p-3"
            >
              <FieldInput
                label="Rose Label"
                value={r.label}
                onChange={(label) =>
                  setDraft({
                    ...draft,
                    roses: draft.roses.map((x, i) =>
                      i === idx ? { ...x, label } : x
                    ),
                  })
                }
              />
              <div className="sm:col-span-2 flex items-end gap-2">
                <div className="flex-1">
                  <FieldInput
                    label="Why I Love You"
                    value={r.reason}
                    onChange={(reason) =>
                      setDraft({
                        ...draft,
                        roses: draft.roses.map((x, i) =>
                          i === idx ? { ...x, reason } : x
                        ),
                      })
                    }
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      roses: draft.roses.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-2 rounded-full bg-rose-50 text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BucketListManagerPanel({
  items: initialItems,
  saving,
  onSave,
}: {
  items: AdminBucketListItem[];
  saving: boolean;
  onSave: (next: AdminBucketListItem[]) => Promise<void>;
}) {
  const [items, setItems] = useState<AdminBucketListItem[]>(initialItems);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Akash &amp; Guddu&apos;s 2027 Delulu Bucket List &amp; Demands
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Demands she picked or custom ideas she added appear with pink badges.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              setItems((prev) => [
                ...prev,
                {
                  id: `bl-${Date.now()}`,
                  title: "Random late-night pani puri run",
                  category: "Desi Romance",
                  isCustom: false,
                  selectedByGuest: false,
                  enabled: true,
                },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE4EF] text-[#D6336C] px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Dream</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(items)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Save Bucket List"}</span>
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((b, idx) => (
          <div
            key={b.id}
            className={`rounded-2xl border p-3.5 flex flex-wrap items-center gap-3 ${
              b.selectedByGuest
                ? "bg-[#FFE4EF]/65 border-[#FF699E]"
                : "bg-white/90 border-[#FFB7D5]/60"
            }`}
          >
            <input
              type="text"
              value={b.title}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((x, i) =>
                    i === idx ? { ...x, title: e.target.value } : x
                  )
                )
              }
              className="flex-1 min-w-[200px] rounded-xl border border-[#FFE4EF] bg-white px-3 py-1.5 text-sm"
            />
            <input
              type="text"
              value={b.category}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((x, i) =>
                    i === idx ? { ...x, category: e.target.value } : x
                  )
                )
              }
              className="w-28 rounded-xl border border-[#FFE4EF] bg-white px-3 py-1.5 text-xs"
            />
            {b.selectedByGuest && (
              <span className="rounded-full bg-[#D6336C] text-white px-2.5 py-0.5 text-[10px] font-semibold">
                Selected by Her ♡
              </span>
            )}
            {b.isCustom && (
              <span className="rounded-full bg-[#E8C5A0]/40 text-[#875820] px-2.5 py-0.5 text-[10px] font-semibold">
                Her Idea
              </span>
            )}
            <button
              type="button"
              onClick={() =>
                setItems((prev) => prev.filter((_, i) => i !== idx))
              }
              className="p-2 rounded-full bg-rose-50 text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. SECURITY SETTINGS (ADMIN PASSWORD + GIRLFRIEND ACCESS CODE)
 * ============================================================================ */
export function SecurityPanel({
  dbConfigured,
  onLogout,
}: {
  dbConfigured: boolean;
  onLogout: () => Promise<void>;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newGuestCode, setNewGuestCode] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch("/api/auth/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || "Could not update password.");
      } else {
        setFeedback(data.message || "Admin password updated.");
        setCurrentPassword("");
        setNewPassword("");
      }
    } catch {
      setError("Network error while updating password.");
    } finally {
      setBusy(false);
    }
  };

  const handleGuestCodeChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch("/api/auth/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "change-guest-code", newGuestCode }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || "Could not update access code.");
      } else {
        setFeedback(data.message || "Girlfriend access code updated.");
        setNewGuestCode("");
      }
    } catch {
      setError("Network error while updating access code.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#261327]">
            Security &amp; Access Control
          </h2>
          <p className="text-xs font-sans text-[#D6336C]">
            Passwords and access codes are scrypt-hashed in MongoDB; sessions use signed HTTP-only cookies.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onLogout()}
          className="rounded-full bg-[#261327] text-white px-5 py-2 text-xs font-sans font-semibold cursor-pointer"
        >
          Sign Out of Admin
        </button>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-300 px-4 py-3 text-xs text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-300 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <form
          onSubmit={handlePasswordChange}
          className="rounded-3xl bg-white/90 border border-[#FFB7D5]/65 p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-[#D6336C]">
            <Lock className="w-4 h-4" />
            <h3 className="font-serif text-lg font-medium text-[#261327]">
              Change Admin Password
            </h3>
          </div>
          <FieldInput
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={setCurrentPassword}
          />
          <FieldInput
            label="New Password (8+ characters)"
            type="password"
            value={newPassword}
            onChange={setNewPassword}
          />
          <button
            type="submit"
            disabled={busy || !dbConfigured || !currentPassword || newPassword.length < 8}
            className="rounded-full bg-[#D6336C] text-white px-5 py-2 text-xs font-sans font-semibold disabled:opacity-50 cursor-pointer"
          >
            Update Admin Password
          </button>
        </form>

        <form
          onSubmit={handleGuestCodeChange}
          className="rounded-3xl bg-white/90 border border-[#FFB7D5]/65 p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-[#D6336C]">
            <KeyRound className="w-4 h-4" />
            <h3 className="font-serif text-lg font-medium text-[#261327]">
              Girlfriend Personal Access Code
            </h3>
          </div>
          <FieldInput
            label="New Secret Access Code"
            type="text"
            value={newGuestCode}
            onChange={setNewGuestCode}
            placeholder="e.g. our-special-date"
          />
          <button
            type="submit"
            disabled={busy || !dbConfigured || newGuestCode.trim().length < 3}
            className="rounded-full bg-[#FF699E] text-white px-5 py-2 text-xs font-sans font-semibold disabled:opacity-50 cursor-pointer"
          >
            Update Her Access Code
          </button>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * REUSABLE COMPACT FORM FIELDS
 * ============================================================================ */
function FieldInput({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-[11px] font-sans uppercase tracking-wider text-[#D6336C] font-semibold mb-1">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#FFB7D5] bg-white px-3.5 py-2 text-sm text-[#261327] focus:outline-none focus:ring-2 focus:ring-[#FF699E]"
      />
    </div>
  );
}

function FieldTextarea({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  rows?: number;
}) {
  return (
    <div>
      <label className="block text-[11px] font-sans uppercase tracking-wider text-[#D6336C] font-semibold mb-1">
        {label}
      </label>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-2xl border border-[#FFB7D5] bg-white px-3.5 py-2.5 text-sm text-[#261327] focus:outline-none focus:ring-2 focus:ring-[#FF699E] resize-y"
      />
    </div>
  );
}

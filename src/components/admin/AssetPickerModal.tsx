"use client";

import React, { useMemo, useState } from "react";
import { X, FolderOpen, Music, Image as ImageIcon, Film, Check } from "lucide-react";
import type {
  AssetManifest,
  AssetMediaType,
  DiscoveredAsset,
} from "@/lib/assets/manifest";
import { formatBytes } from "@/components/admin/types";

export interface AssetPickerModalProps {
  open: boolean;
  manifest: AssetManifest;
  filterKind?: AssetMediaType | "all";
  title: string;
  selectedPath?: string;
  onSelect: (assetPath: string) => void;
  onClose: () => void;
}

export function AssetPickerModal({
  open,
  manifest,
  filterKind = "all",
  title,
  selectedPath,
  onSelect,
  onClose,
}: AssetPickerModalProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const filteredAssets = useMemo(() => {
    return manifest.items.filter((item) => {
      if (filterKind !== "all" && item.mediaType !== filterKind) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      return true;
    });
  }, [categoryFilter, filterKind, manifest.items]);

  if (!open) return null;

  const categories = Array.from(
    new Set(
      manifest.items
        .filter((a) => filterKind === "all" || a.mediaType === filterKind)
        .map((a) => a.category)
    )
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#261327]/55 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[85dvh] flex flex-col rounded-[28px] bg-[#FFF8FB] border border-[#FFB7D5] shadow-2xl text-[#261327] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#FFE4EF] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-medium text-[#261327]">
              {title}
            </h3>
            <p className="text-xs font-sans text-[#D6336C]">
              Auto-discovered from local <code className="font-mono">assets/</code> folders
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close asset picker"
            className="p-2 rounded-full bg-[#FFE4EF] text-[#D6336C] hover:bg-[#FFB7D5]/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Pills */}
        {categories.length > 0 && (
          <div className="px-6 py-3 bg-[#FFE4EF]/45 border-b border-[#FFE4EF] flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`rounded-full px-3 py-1 text-xs font-sans font-medium cursor-pointer ${
                categoryFilter === "all"
                  ? "bg-[#D6336C] text-white"
                  : "bg-white text-[#261327]/75 border border-[#FFB7D5]"
              }`}
            >
              All (
              {
                manifest.items.filter(
                  (a) => filterKind === "all" || a.mediaType === filterKind
                ).length
              }
              )
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3 py-1 text-xs font-sans font-medium capitalize cursor-pointer ${
                  categoryFilter === cat
                    ? "bg-[#D6336C] text-white"
                    : "bg-white text-[#261327]/75 border border-[#FFB7D5]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Asset Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {filteredAssets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#FFB7D5] bg-[#FFE4EF]/30 p-8 text-center">
              <FolderOpen className="w-10 h-10 text-[#FF699E] mx-auto mb-3" />
              <p className="font-serif text-lg text-[#261327]">
                No matching local assets found yet
              </p>
              <p className="mt-1.5 text-xs font-sans text-[#261327]/70 max-w-md mx-auto leading-relaxed">
                Add your JPG, PNG, WEBP, MP3, WAV, or MP4 files inside{" "}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded">
                  assets/{filterKind === "audio" ? "music" : "photos"}/
                </code>{" "}
                and run <code className="font-mono">npm run assets:manifest</code>{" "}
                (automatic on dev/build).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filteredAssets.map((item: DiscoveredAsset) => {
                const isSelected = selectedPath === item.assetPath;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelect(item.assetPath);
                      onClose();
                    }}
                    className={`group text-left rounded-2xl border p-3 transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#D6336C] bg-[#FFE4EF]/75 ring-2 ring-[#FF699E]/40"
                        : "border-[#FFB7D5]/60 bg-white hover:border-[#FF699E] hover:shadow-md"
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#FFE4EF]/50 flex items-center justify-center">
                      {item.mediaType === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.mediaUrl}
                          alt={item.filename}
                          className="w-full h-full object-contain"
                        />
                      ) : item.mediaType === "audio" ? (
                        <div className="flex flex-col items-center gap-1.5 text-[#D6336C]">
                          <Music className="w-8 h-8" />
                          <span className="text-[11px] font-sans uppercase tracking-wider">
                            {item.mimeType}
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-[#D6336C]">
                          <Film className="w-8 h-8" />
                          <span className="text-[11px] font-sans uppercase tracking-wider">
                            Video
                          </span>
                        </div>
                      )}
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#D6336C] text-white flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5">
                      <p className="text-xs font-sans font-semibold text-[#261327] truncate">
                        {item.filename}
                      </p>
                      <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#261327]/60">
                        <span className="capitalize inline-flex items-center gap-1">
                          {item.mediaType === "image" && (
                            <ImageIcon className="w-3 h-3" />
                          )}
                          {item.category}
                        </span>
                        <span>{formatBytes(item.sizeBytes)}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

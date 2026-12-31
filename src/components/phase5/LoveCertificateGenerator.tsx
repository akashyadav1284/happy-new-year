"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Share2, Sparkles, Check } from "lucide-react";

export interface LoveCertificateGeneratorProps {
  girlfriendName: string;
  authorName: string;
  photoSrc?: string;
  quote: string;
  dateLabel?: string;
}

const CERT_W = 1080;
const CERT_H = 1920;

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = "";
  let cursorY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = words[i];
      cursorY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, cursorY);
    cursorY += lineHeight;
  }
  return cursorY;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeartPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + 6 * scale);
  ctx.bezierCurveTo(
    cx - 12 * scale,
    cy - 6 * scale,
    cx - 22 * scale,
    cy + 10 * scale,
    cx,
    cy + 24 * scale
  );
  ctx.bezierCurveTo(
    cx + 22 * scale,
    cy + 10 * scale,
    cx + 12 * scale,
    cy - 6 * scale,
    cx,
    cy + 6 * scale
  );
  ctx.closePath();
}

export function LoveCertificateGenerator({
  girlfriendName,
  authorName,
  photoSrc,
  quote,
  dateLabel = "1 January 2027",
}: LoveCertificateGeneratorProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [generating, setGenerating] = useState(true);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const renderCertificate = useCallback(async () => {
    setGenerating(true);
    try {
      if (typeof document !== "undefined" && document.fonts?.ready) {
        await document.fonts.ready.catch(() => {});
      }

      const canvas = document.createElement("canvas");
      canvas.width = CERT_W;
      canvas.height = CERT_H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // 1. Soft Midnight Plum outer vignette + Blush Pink / Pearl parchment base
      const bgGrad = ctx.createLinearGradient(0, 0, CERT_W, CERT_H);
      bgGrad.addColorStop(0, "#261327");
      bgGrad.addColorStop(0.5, "#3a163b");
      bgGrad.addColorStop(1, "#261327");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CERT_W, CERT_H);

      // Soft pink radial aura
      const aura = ctx.createRadialGradient(
        CERT_W / 2,
        CERT_H * 0.42,
        60,
        CERT_W / 2,
        CERT_H * 0.42,
        680
      );
      aura.addColorStop(0, "rgba(255, 105, 158, 0.25)");
      aura.addColorStop(1, "rgba(38, 19, 39, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, CERT_W, CERT_H);

      // Pearl card inset
      const pad = 56;
      const cardGrad = ctx.createLinearGradient(pad, pad, CERT_W - pad, CERT_H - pad);
      cardGrad.addColorStop(0, "#FFF8FB");
      cardGrad.addColorStop(0.55, "#FFE4EF");
      cardGrad.addColorStop(1, "#FFF8FB");
      drawRoundedRectPath(ctx, pad, pad, CERT_W - pad * 2, CERT_H - pad * 2, 42);
      ctx.fillStyle = cardGrad;
      ctx.fill();

      // Double Champagne Gold border
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#E8C5A0";
      drawRoundedRectPath(
        ctx,
        pad + 20,
        pad + 20,
        CERT_W - (pad + 20) * 2,
        CERT_H - (pad + 20) * 2,
        30
      );
      ctx.stroke();

      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(214, 51, 108, 0.35)";
      drawRoundedRectPath(
        ctx,
        pad + 34,
        pad + 34,
        CERT_W - (pad + 34) * 2,
        CERT_H - (pad + 34) * 2,
        24
      );
      ctx.stroke();

      // Subtle scattered starlight dots on certificate
      for (let i = 0; i < 42; i++) {
        const sx = 120 + ((i * 211) % (CERT_W - 240));
        const sy = 120 + ((i * 389) % (CERT_H - 240));
        ctx.fillStyle =
          i % 2 === 0 ? "rgba(232,197,160,0.45)" : "rgba(255,105,158,0.28)";
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3) + 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Header Eyebrow
      ctx.textAlign = "center";
      ctx.fillStyle = "#D6336C";
      ctx.font = "600 24px Manrope, sans-serif";
      ctx.fillText("OUR UNIVERSE • DIGITAL KEEPSAKE", CERT_W / 2, 168);

      // Certificate Main Title
      ctx.fillStyle = "#261327";
      ctx.font = "500 72px 'Playfair Display', Georgia, serif";
      ctx.fillText("365 More Days of Us", CERT_W / 2, 260);

      // Date pill
      ctx.fillStyle = "#B8844A";
      ctx.font = "italic 34px 'Playfair Display', Georgia, serif";
      ctx.fillText(dateLabel, CERT_W / 2, 326);

      // Couple Photograph Frame (preserves aspect ratio without face cropping)
      const frameX = 160;
      const frameY = 385;
      const frameW = CERT_W - 320;
      const frameH = 620;

      ctx.save();
      drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 28);
      ctx.fillStyle = "#FFF8FB";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#E8C5A0";
      ctx.stroke();
      ctx.clip();

      let photoDrawn = false;
      if (photoSrc) {
        try {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.crossOrigin = "anonymous";
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error("img"));
            el.src = photoSrc;
          });
          const scale = Math.min(
            (frameW - 24) / Math.max(1, img.naturalWidth),
            (frameH - 24) / Math.max(1, img.naturalHeight)
          );
          const drawW = img.naturalWidth * scale;
          const drawH = img.naturalHeight * scale;
          const dx = frameX + (frameW - drawW) / 2;
          const dy = frameY + (frameH - drawH) / 2;
          ctx.drawImage(img, dx, dy, drawW, drawH);
          photoDrawn = true;
        } catch {
          photoDrawn = false;
        }
      }

      if (!photoDrawn) {
        const phGrad = ctx.createLinearGradient(
          frameX,
          frameY,
          frameX + frameW,
          frameY + frameH
        );
        phGrad.addColorStop(0, "#FFE4EF");
        phGrad.addColorStop(1, "#FFB7D5");
        ctx.fillStyle = phGrad;
        ctx.fillRect(frameX, frameY, frameW, frameH);
        ctx.fillStyle = "#D6336C";
        drawHeartPath(ctx, CERT_W / 2, frameY + frameH / 2 - 48, 4.2);
        ctx.fill();
      }
      ctx.restore();

      // Names & Infinity Symbol
      ctx.fillStyle = "#D6336C";
      ctx.font = "400 84px 'Great Vibes', Georgia, cursive";
      ctx.fillText(`${girlfriendName}  &  ${authorName}`, CERT_W / 2, 1135);

      ctx.fillStyle = "#B8844A";
      ctx.font = "400 72px Georgia, serif";
      ctx.fillText("∞", CERT_W / 2, 1222);

      // Personalised Quote
      ctx.fillStyle = "#261327";
      ctx.font = "italic 36px 'Playfair Display', Georgia, serif";
      const endY = wrapCanvasText(
        ctx,
        `“${quote}”`,
        CERT_W / 2,
        1310,
        CERT_W - 220,
        54
      );

      // Decorative Gold Divider
      const divY = Math.max(endY + 34, 1510);
      ctx.strokeStyle = "#E8C5A0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(CERT_W / 2 - 180, divY);
      ctx.lineTo(CERT_W / 2 + 180, divY);
      ctx.stroke();

      // Handwritten Signature + Footer
      ctx.fillStyle = "#D6336C";
      ctx.font = "400 74px 'Great Vibes', Georgia, cursive";
      ctx.fillText(authorName, CERT_W / 2, divY + 110);

      ctx.fillStyle = "rgba(38, 19, 39, 0.65)";
      ctx.font = "500 22px Manrope, sans-serif";
      ctx.fillText(
        "SEALED WITH LOVE FOR EVERY TOMORROW • 2027",
        CERT_W / 2,
        CERT_H - 135
      );

      setDataUrl(canvas.toDataURL("image/png"));
    } finally {
      setGenerating(false);
    }
  }, [authorName, dateLabel, girlfriendName, photoSrc, quote]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      void renderCertificate();
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function"
      ) {
        setCanNativeShare(true);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [renderCertificate]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "365-more-days-of-us-2027.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setStatusNote("Saved keepsake to your device ♡");
    window.setTimeout(() => setStatusNote(null), 3200);
  };

  const handleNativeShare = async () => {
    if (!dataUrl || typeof navigator.share !== "function") return;
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], "365-more-days-of-us-2027.png", {
        type: "image/png",
      });
      if (navigator.canShare && !navigator.canShare({ files: [file] })) {
        handleDownload();
        return;
      }
      await navigator.share({
        title: "365 More Days of Us",
        text: `${girlfriendName} & ${authorName} — Happy New Year 2027 ♡`,
        files: [file],
      });
      setStatusNote("Shared with love ♡");
    } catch {
      // User cancelled native share sheet
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-4">
      <div className="relative w-full max-w-[260px] sm:max-w-[285px] aspect-[9/16] rounded-[26px] overflow-hidden border-2 border-[#E8C5A0]/80 shadow-[0_24px_70px_rgba(214,51,108,0.35)] bg-[#261327] flex items-center justify-center">
        {generating || !dataUrl ? (
          <div className="flex flex-col items-center gap-2 text-[#FFE4EF] p-6 text-center">
            <Sparkles className="w-6 h-6 text-[#E8C5A0] animate-spin" />
            <span className="font-serif italic text-sm">
              Crafting your 1080×1920 keepsake...
            </span>
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={dataUrl}
            alt="365 More Days of Us — Digital Love Certificate"
            className="w-full h-full object-contain"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
        <button
          type="button"
          onClick={handleDownload}
          disabled={!dataUrl}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF699E] to-[#D6336C] text-white px-5 py-2.5 text-xs sm:text-sm font-sans font-semibold shadow-lg hover:brightness-110 active:scale-95 disabled:opacity-50 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download Keepsake (PNG)</span>
        </button>

        {canNativeShare && (
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            disabled={!dataUrl}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#FFF8FB] text-[#D6336C] border border-[#E8C5A0] px-4 py-2.5 text-xs sm:text-sm font-sans font-semibold shadow hover:scale-[1.02] active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </button>
        )}
      </div>

      {statusNote && (
        <p className="inline-flex items-center gap-1.5 text-xs font-serif italic text-[#FFE4EF]">
          <Check className="w-3.5 h-3.5 text-[#E8C5A0]" />
          <span>{statusNote}</span>
        </p>
      )}
    </div>
  );
}

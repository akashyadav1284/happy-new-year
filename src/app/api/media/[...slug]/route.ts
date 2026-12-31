import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireGuestOrAdmin } from "@/lib/auth/session";

const ASSETS_ROOT = path.resolve(process.cwd(), "assets");

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".mp4": "video/mp4",
};

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string[] }> }
) {
  const auth = await requireGuestOrAdmin();
  if (!auth.ok) return auth.response;

  const { slug } = await context.params;
  if (!Array.isArray(slug) || slug.length === 0) {
    return NextResponse.json({ error: "Invalid asset path" }, { status: 400 });
  }

  const decodedParts = slug.map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });

  const resolved = path.resolve(ASSETS_ROOT, ...decodedParts);
  if (!resolved.startsWith(ASSETS_ROOT + path.sep)) {
    return NextResponse.json({ error: "Forbidden path" }, { status: 403 });
  }

  if (!fs.existsSync(resolved)) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }

  const stat = fs.statSync(resolved);
  if (!stat.isFile()) {
    return NextResponse.json({ error: "Not a file" }, { status: 400 });
  }

  const ext = path.extname(resolved).toLowerCase();
  const isAudioFolder =
    decodedParts[0] === "music" || decodedParts[0] === "sounds";
  const contentType =
    ext === ".mp4" && isAudioFolder ? "audio/mp4" : MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ error: "Unsupported media type" }, { status: 415 });
  }

  const totalSize = stat.size;
  const rangeHeader = request.headers.get("range");

  // Support HTTP Byte-Range requests for smooth MP3/WAV seeking & MP4 streaming
  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-");
    const start = Number.parseInt(startStr || "0", 10);
    const end = endStr
      ? Math.min(totalSize - 1, Number.parseInt(endStr, 10))
      : totalSize - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${totalSize}` },
      });
    }

    const chunkSize = end - start + 1;
    const buffer = Buffer.alloc(chunkSize);
    const fd = fs.openSync(resolved, "r");
    try {
      fs.readSync(fd, buffer, 0, chunkSize, start);
    } finally {
      fs.closeSync(fd);
    }

    return new NextResponse(buffer, {
      status: 206,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(chunkSize),
        "Content-Range": `bytes ${start}-${end}/${totalSize}`,
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, no-store, max-age=0",
        "X-Robots-Tag": "noindex, nofollow, noimageindex",
      },
    });
  }

  const fileBuffer = fs.readFileSync(resolved);
  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(totalSize),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store, max-age=0",
      "X-Robots-Tag": "noindex, nofollow, noimageindex",
    },
  });
}

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, "assets");
const OUT_DIR = path.join(ROOT, "src", "generated");
const OUT_FILE = path.join(OUT_DIR, "asset-manifest.json");

const CATEGORIES = [
  "photos",
  "memories",
  "music",
  "covers",
  "gifts",
  "backgrounds",
  "videos",
  "sounds",
];

const EXTENSION_MAP = {
  ".jpg": { mediaType: "image", mimeType: "image/jpeg" },
  ".jpeg": { mediaType: "image", mimeType: "image/jpeg" },
  ".png": { mediaType: "image", mimeType: "image/png" },
  ".webp": { mediaType: "image", mimeType: "image/webp" },
  ".mp3": { mediaType: "audio", mimeType: "audio/mpeg" },
  ".wav": { mediaType: "audio", mimeType: "audio/wav" },
  ".m4a": { mediaType: "audio", mimeType: "audio/mp4" },
  ".mp4": { mediaType: "video", mimeType: "video/mp4" },
};

function scanCategory(category) {
  const dir = path.join(ASSETS_DIR, category);
  if (!fs.existsSync(dir)) return [];

  const results = [];

  function walk(currentDir, relParts) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath, [...relParts, entry.name]);
        continue;
      }
      const ext = path.extname(entry.name).toLowerCase();
      const meta = EXTENSION_MAP[ext];
      if (!meta) continue;

      const stat = fs.statSync(fullPath);
      const relativeSegments = [category, ...relParts, entry.name];
      const urlSlug = relativeSegments.map(encodeURIComponent).join("/");
      const assetPath = `assets/${relativeSegments.join("/")}`;

      const isAudioFolder = category === "music" || category === "sounds";
      const resolvedType =
        ext === ".mp4" && isAudioFolder ? "audio" : meta.mediaType;
      const resolvedMime =
        ext === ".mp4" && isAudioFolder ? "audio/mp4" : meta.mimeType;

      results.push({
        id: assetPath,
        category,
        filename: entry.name,
        assetPath,
        mediaUrl: `/api/media/${urlSlug}`,
        mediaType: resolvedType,
        mimeType: resolvedMime,
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
      });
    }
  }

  walk(dir, []);
  results.sort((a, b) => a.filename.localeCompare(b.filename));
  return results;
}

export function generateAssetManifest() {
  for (const cat of CATEGORIES) {
    fs.mkdirSync(path.join(ASSETS_DIR, cat), { recursive: true });
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const items = CATEGORIES.flatMap((cat) => scanCategory(cat));
  const manifest = {
    generatedAt: new Date().toISOString(),
    totalCount: items.length,
    categories: CATEGORIES,
    items,
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  return manifest;
}

// Run when invoked directly via CLI
const invokedDirectly =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

if (invokedDirectly) {
  const manifest = generateAssetManifest();
  console.log(
    `[assets] Generated manifest with ${manifest.totalCount} discovered asset(s).`
  );
}

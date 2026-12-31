import rawManifest from "@/generated/asset-manifest.json";

export type AssetCategory =
  | "photos"
  | "memories"
  | "music"
  | "covers"
  | "gifts"
  | "backgrounds"
  | "videos"
  | "sounds";

export type AssetMediaType = "image" | "audio" | "video";

export interface DiscoveredAsset {
  id: string;
  category: AssetCategory;
  filename: string;
  assetPath: string;
  mediaUrl: string;
  mediaType: AssetMediaType;
  mimeType: string;
  sizeBytes: number;
  updatedAt: string;
}

export interface AssetManifest {
  generatedAt: string;
  totalCount: number;
  categories: string[];
  items: DiscoveredAsset[];
}

export function getAssetManifest(): AssetManifest {
  return rawManifest as AssetManifest;
}

export function resolveMediaUrl(assetPathOrUrl?: string | null): string {
  if (!assetPathOrUrl) return "";
  if (
    assetPathOrUrl.startsWith("/api/media/") ||
    assetPathOrUrl.startsWith("/")
  ) {
    return assetPathOrUrl;
  }
  const normalized = assetPathOrUrl.replace(/\\/g, "/");
  const found = (rawManifest as AssetManifest).items.find(
    (item) => item.assetPath === normalized || item.id === normalized
  );
  if (found) return found.mediaUrl;
  if (normalized.startsWith("assets/")) {
    const slug = normalized
      .slice("assets/".length)
      .split("/")
      .map(encodeURIComponent)
      .join("/");
    return `/api/media/${slug}`;
  }
  return assetPathOrUrl;
}

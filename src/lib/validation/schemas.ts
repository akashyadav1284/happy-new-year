export function sanitizeString(val: unknown, maxLen = 5000): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

export function sanitizeStringArray(val: unknown, maxItems = 50, maxLen = 500): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .slice(0, maxItems)
    .map((v) => sanitizeString(v, maxLen))
    .filter(Boolean);
}

export function isNonEmptyString(val: unknown, minLen = 1, maxLen = 200): val is string {
  return typeof val === "string" && val.trim().length >= minLen && val.trim().length <= maxLen;
}

export function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeId(val: unknown): string {
  if (typeof val !== "string") return "";
  return val.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
}

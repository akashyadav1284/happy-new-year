import { NextResponse } from "next/server";
import { getAssetManifest } from "@/lib/assets/manifest";
import { requireAdmin } from "@/lib/auth/session";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const manifest = getAssetManifest();
  return NextResponse.json(manifest);
}

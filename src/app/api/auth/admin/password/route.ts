import { NextResponse } from "next/server";
import { hashSecret, verifySecret } from "@/lib/auth/crypto";
import { requireAdmin } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { AdminModel, WebsiteSettingsModel } from "@/lib/db/models";
import { isNonEmptyString } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let body: {
    action?: unknown;
    currentPassword?: unknown;
    newPassword?: unknown;
    newGuestCode?: unknown;
  } = {};

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  await connectDB();

  if (body.action === "change-guest-code") {
    if (!isNonEmptyString(body.newGuestCode, 3, 80)) {
      return NextResponse.json(
        { error: "Access code must be between 3 and 80 characters." },
        { status: 400 }
      );
    }

    await WebsiteSettingsModel.updateOne(
      { key: "primary" },
      { $set: { guestCodeHash: hashSecret(body.newGuestCode.trim()), updatedAt: new Date() } }
    );
    return NextResponse.json({
      ok: true,
      message: "Girlfriend access code updated securely.",
    });
  }

  if (
    !isNonEmptyString(body.currentPassword, 4, 200) ||
    !isNonEmptyString(body.newPassword, 8, 200)
  ) {
    return NextResponse.json(
      { error: "Current password and a new password (8+ chars) are required." },
      { status: 400 }
    );
  }

  const admin = await AdminModel.findOne({ username: "admin" });
  if (!admin || !verifySecret(body.currentPassword.trim(), admin.passwordHash)) {
    return NextResponse.json(
      { error: "Current password is incorrect." },
      { status: 401 }
    );
  }

  admin.passwordHash = hashSecret(body.newPassword.trim());
  admin.updatedAt = new Date();
  await admin.save();

  return NextResponse.json({
    ok: true,
    message: "Admin password updated securely.",
  });
}

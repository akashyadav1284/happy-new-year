import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireGuestOrAdmin } from "@/lib/auth/session";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import { NotificationModel, WishModel } from "@/lib/db/models";
import { isNonEmptyString, sanitizeString } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const auth = await requireGuestOrAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "MongoDB not configured." },
      { status: 503 }
    );
  }

  let body: { text?: unknown } = {};
  try {
    body = (await request.json()) as { text?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  if (!isNonEmptyString(body.text, 2, 600)) {
    return NextResponse.json(
      { error: "Wish text must be 2–600 characters." },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const count = await WishModel.countDocuments();
    const number = count + 1;
    const angle = number * 2.3999632;
    const radius = 1.3 + Math.sqrt(number / 30) * 3.1;
    const id = `wish-guest-${crypto.randomUUID().slice(0, 8)}`;

    const doc = await WishModel.create({
      id,
      number,
      text: sanitizeString(body.text, 600),
      x: Number((Math.cos(angle) * radius).toFixed(3)),
      z: Number((Math.sin(angle) * radius * 0.72 - 0.5).toFixed(3)),
      enabled: true,
      submittedByGuest: true,
      createdAt: new Date(),
    });

    await NotificationModel.create({
      id: `notif-${crypto.randomUUID()}`,
      type: "wish",
      title: "She Added a New Wish",
      summary: doc.text,
      referenceId: id,
      isRead: false,
      createdAt: new Date(),
    });

    return NextResponse.json({ ok: true, wish: doc }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save wish." },
      { status: 500 }
    );
  }
}

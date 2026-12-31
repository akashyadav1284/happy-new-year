import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireGuestOrAdmin } from "@/lib/auth/session";
import { connectDB, isDatabaseConfigured } from "@/lib/db/mongoose";
import { BucketListModel, NotificationModel } from "@/lib/db/models";
import {
  sanitizeId,
  sanitizeString,
  sanitizeStringArray,
} from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const auth = await requireGuestOrAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "local-preview" });
  }

  let body: {
    selectedIds?: unknown;
    customIdeas?: unknown;
  } = {};

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const selectedIds = sanitizeStringArray(body.selectedIds, 100, 80);

  try {
    await connectDB();

    await BucketListModel.updateMany({}, { $set: { selectedByGuest: false } });
    if (selectedIds.length > 0) {
      await BucketListModel.updateMany(
        { id: { $in: selectedIds } },
        { $set: { selectedByGuest: true } }
      );
    }

    let addedCustomCount = 0;
    if (Array.isArray(body.customIdeas)) {
      for (const raw of body.customIdeas.slice(0, 30)) {
        const idea = raw as { id?: unknown; title?: unknown; category?: unknown };
        const id = sanitizeId(idea.id);
        const title = sanitizeString(idea.title, 300);
        if (!id || !title) continue;
        const exists = await BucketListModel.findOne({ id }).lean();
        if (!exists) {
          await BucketListModel.create({
            id,
            title,
            category: sanitizeString(idea.category, 60) || "Your Dream",
            isCustom: true,
            selectedByGuest: selectedIds.includes(id),
            enabled: true,
            createdAt: new Date(),
          });
          addedCustomCount += 1;
        }
      }
    }

    if (selectedIds.length > 0 || addedCustomCount > 0) {
      const summary = `Guddu selected ${selectedIds.length} 2027 demand(s)${
        addedCustomCount > 0 ? ` and added ${addedCustomCount} custom demand(s)` : ""
      }.`;
      const existingNotif = await NotificationModel.findOne({
        type: "bucket",
        isRead: false,
      });
      if (existingNotif) {
        existingNotif.title = "2027 Delulu Bucket List Updated";
        existingNotif.summary = summary;
        existingNotif.createdAt = new Date();
        await existingNotif.save();
      } else {
        await NotificationModel.create({
          id: `notif-${crypto.randomUUID()}`,
          type: "bucket",
          title: "2027 Delulu Bucket List Updated",
          summary,
          referenceId: "bucket-list",
          isRead: false,
          createdAt: new Date(),
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to save bucket list selections." },
      { status: 500 }
    );
  }
}

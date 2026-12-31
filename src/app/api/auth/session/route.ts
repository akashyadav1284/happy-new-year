import { NextResponse } from "next/server";
import {
  getAdminSession,
  getGuestSession,
  isGuestGateActive,
} from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/db/mongoose";

export async function GET() {
  const [admin, guest] = await Promise.all([
    getAdminSession(),
    getGuestSession(),
  ]);

  return NextResponse.json({
    isAdmin: Boolean(admin),
    isGuest: Boolean(guest),
    dbConfigured: isDatabaseConfigured(),
    guestGateRequired: isGuestGateActive() && !admin && !guest,
  });
}

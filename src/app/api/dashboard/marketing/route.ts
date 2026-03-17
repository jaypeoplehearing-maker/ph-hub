import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  getWeeklyReferralData,
  getReferralSourceData,
  getMdReferralData,
  getEntData,
} from "@/lib/queries/marketing";
import { startOfWeek, startOfMonth, endOfMonth } from "date-fns";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const tab = searchParams.get("tab") ?? "weekly";
  const weekStartParam = searchParams.get("weekStart");
  const startParam = searchParams.get("start");
  const endParam = searchParams.get("end");

  try {
    if (tab === "weekly") {
      const weekStart = weekStartParam
        ? new Date(weekStartParam)
        : startOfWeek(new Date(), { weekStartsOn: 1 });

      if (isNaN(weekStart.getTime())) {
        return NextResponse.json({ error: "Invalid weekStart" }, { status: 400 });
      }

      const data = await getWeeklyReferralData(weekStart);
      return NextResponse.json(data);
    }

    // For date-range tabs, default to current month
    const now = new Date();
    const defaultStart = startOfMonth(now);
    const defaultEnd = endOfMonth(now);
    const start = startParam ? new Date(startParam) : defaultStart;
    const end = endParam ? new Date(endParam) : defaultEnd;

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
    }

    if (tab === "referral_sources") {
      const data = await getReferralSourceData(start, end);
      return NextResponse.json(data);
    }

    if (tab === "md_referrals") {
      const data = await getMdReferralData(start, end);
      return NextResponse.json(data);
    }

    if (tab === "ent") {
      const data = await getEntData(start, end);
      return NextResponse.json(data);
    }

    return NextResponse.json({ error: "Invalid tab" }, { status: 400 });
  } catch (err) {
    console.error("Error fetching marketing data:", err);
    return NextResponse.json(
      { error: "Failed to fetch marketing data" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      weekStart: string;
      channel: string;
      newLeads: number;
      goalLeads?: number;
      notes?: string;
    };

    const { weekStart, channel, newLeads, goalLeads, notes } = body;

    if (!weekStart || !channel || newLeads === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const weekStartDate = new Date(weekStart);
    if (isNaN(weekStartDate.getTime())) {
      return NextResponse.json({ error: "Invalid weekStart" }, { status: 400 });
    }

    // Import prisma lazily to avoid top-level import issues
    const { prisma } = await import("@/lib/prisma");
    const { Prisma } = await import("@prisma/client");

    await prisma.$executeRaw(
      Prisma.sql`
        INSERT INTO weekly_referral_entries (week_start, channel, new_leads, goal_leads, notes, created_by_id)
        VALUES (${weekStart}, ${channel}, ${newLeads}, ${goalLeads ?? 0}, ${notes ?? ""}, ${String(session.user.staffId ?? "")})
        ON CONFLICT (week_start, channel)
        DO UPDATE SET
          new_leads = EXCLUDED.new_leads,
          goal_leads = EXCLUDED.goal_leads,
          notes = EXCLUDED.notes
      `
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error saving weekly referral entry:", err);
    return NextResponse.json(
      { error: "Failed to save entry" },
      { status: 500 }
    );
  }
}

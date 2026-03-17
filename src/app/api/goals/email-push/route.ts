/**
 * POST /api/goals/email-push
 *
 * Receives a parsed email (from a mail relay or webhook like AWS SES → Lambda → here).
 * Parses the body for goal values and upserts them into the goals table.
 *
 * Expected email format:
 *   From: manager@peoplehearing.com
 *   Subject: GOALS Week 2026-03-17
 *   Body:
 *     Birchmount HA Units: 12
 *     Dr. Smith Revenue: 45000
 *     all ha_revenue: 250000
 *
 * Security: Validates sender domain + a shared webhook secret header.
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { startOfWeek, parseISO } from "date-fns";

const VALID_METRICS = [
  "ha_units",
  "revenue",
  "ha_revenue",
  "non_ha_revenue",
  "new_pts",
  "conversions",
];

const METRIC_ALIASES: Record<string, string> = {
  "ha units": "ha_units",
  "ha revenue": "ha_revenue",
  "non-ha revenue": "non_ha_revenue",
  "non ha revenue": "non_ha_revenue",
  "new patients": "new_pts",
  "new pts": "new_pts",
  revenue: "revenue",
  conversions: "conversions",
  units: "ha_units",
};

interface ParsedGoal {
  dimension: string;
  dimensionValue: string;
  metric: string;
  targetValue: number;
}

function parseEmailBody(body: string): ParsedGoal[] {
  const goals: ParsedGoal[] = [];
  const lines = body.split(/\r?\n/);

  for (const line of lines) {
    // Match: "Dimension Value metric: number"
    // e.g. "Birchmount HA Units: 12" or "Dr. Smith Revenue: 45000" or "all ha_revenue: 250000"
    const match = line.match(/^(.+?)\s+([\w\s-]+):\s*([\d,]+\.?\d*)$/i);
    if (!match) continue;

    const [, dimRaw, metricRaw, valueRaw] = match;
    const metricKey =
      METRIC_ALIASES[metricRaw.trim().toLowerCase()] ??
      (VALID_METRICS.includes(metricRaw.trim().toLowerCase())
        ? metricRaw.trim().toLowerCase()
        : null);

    if (!metricKey) continue;

    const targetValue = parseFloat(valueRaw.replace(/,/g, ""));
    if (isNaN(targetValue)) continue;

    const dimVal = dimRaw.trim();
    // Determine dimension type: "all" → company, else try to match provider or location
    const dimension =
      dimVal.toLowerCase() === "all"
        ? "company"
        : dimVal.match(/^dr\.|^[A-Z][a-z]+ [A-Z][a-z]+$/)
          ? "provider"
          : "location";

    goals.push({
      dimension,
      dimensionValue: dimVal,
      metric: metricKey,
      targetValue,
    });
  }

  return goals;
}

function parseSubjectPeriod(subject: string): {
  periodType: string;
  periodStart: Date;
} | null {
  // "GOALS Week 2026-03-17" or "GOALS Month 2026-03" or "GOALS Quarter 2026-Q1"
  const weekMatch = subject.match(/GOALS\s+Week\s+(\d{4}-\d{2}-\d{2})/i);
  if (weekMatch) {
    const date = parseISO(weekMatch[1]);
    return { periodType: "week", periodStart: startOfWeek(date, { weekStartsOn: 1 }) };
  }

  const monthMatch = subject.match(/GOALS\s+Month\s+(\d{4}-\d{2})/i);
  if (monthMatch) {
    return { periodType: "month", periodStart: parseISO(`${monthMatch[1]}-01`) };
  }

  return null;
}

export async function POST(req: NextRequest) {
  // Validate shared secret
  const secret = req.headers.get("x-webhook-secret");
  if (secret !== process.env.INGEST_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json() as {
    from: string;
    subject: string;
    text: string;
  };

  // Validate sender domain
  if (!body.from?.endsWith("@peoplehearing.com")) {
    return NextResponse.json(
      { error: "Only @peoplehearing.com senders are accepted" },
      { status: 403 }
    );
  }

  const period = parseSubjectPeriod(body.subject ?? "");
  if (!period) {
    return NextResponse.json(
      { error: "Could not parse period from subject. Use format: GOALS Week 2026-03-17" },
      { status: 400 }
    );
  }

  const parsedGoals = parseEmailBody(body.text ?? "");
  if (parsedGoals.length === 0) {
    return NextResponse.json(
      { error: "No valid goal lines found in email body" },
      { status: 400 }
    );
  }

  // Upsert all parsed goals
  const results = await Promise.allSettled(
    parsedGoals.map((g) =>
      prisma.goal.upsert({
        where: {
          periodType_periodStart_dimension_dimensionValue_metric: {
            periodType: period.periodType,
            periodStart: period.periodStart,
            dimension: g.dimension,
            dimensionValue: g.dimensionValue,
            metric: g.metric,
          },
        },
        update: { targetValue: g.targetValue, source: "email" },
        create: {
          periodType: period.periodType,
          periodStart: period.periodStart,
          dimension: g.dimension,
          dimensionValue: g.dimensionValue,
          metric: g.metric,
          targetValue: g.targetValue,
          source: "email",
        },
      })
    )
  );

  const succeeded = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.filter((r) => r.status === "rejected").length;

  return NextResponse.json({
    success: true,
    message: `Updated ${succeeded} goal(s)${failed > 0 ? `, ${failed} failed` : ""}`,
    period,
    goals: parsedGoals,
  });
}

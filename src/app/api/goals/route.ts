import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { Prisma } from "@prisma/client";

type GoalRow = {
  id: unknown;
  period_type: unknown;
  period_start: unknown;
  dimension: unknown;
  dimension_value: unknown;
  metric: unknown;
  target_value: unknown;
  created_at: unknown;
  updated_at: unknown;
};

type GoalBody = {
  periodType: string;
  periodStart: string;
  dimension: string;
  dimensionValue: string;
  metric: string;
  targetValue: number;
};

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const periodType = searchParams.get("periodType") ?? undefined;
  const periodStart = searchParams.get("periodStart") ?? undefined;
  const dimension = searchParams.get("dimension") ?? undefined;

  try {
    const rows = await prisma.$queryRaw<GoalRow[]>(
      Prisma.sql`
        SELECT
          id, period_type, period_start, dimension, dimension_value,
          metric, target_value, created_at, updated_at
        FROM goals
        WHERE 1=1
          ${periodType ? Prisma.sql`AND period_type = ${periodType}` : Prisma.empty}
          ${periodStart ? Prisma.sql`AND period_start = ${new Date(periodStart)}` : Prisma.empty}
          ${dimension ? Prisma.sql`AND dimension = ${dimension}` : Prisma.empty}
        ORDER BY dimension, dimension_value, metric
      `
    );

    const goals = rows.map((r) => ({
      id: String(r.id),
      periodType: String(r.period_type),
      periodStart: r.period_start instanceof Date
        ? r.period_start.toISOString().split("T")[0]
        : String(r.period_start),
      dimension: String(r.dimension),
      dimensionValue: String(r.dimension_value),
      metric: String(r.metric),
      targetValue: Number(r.target_value),
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
      updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
    }));

    return NextResponse.json(goals);
  } catch (error) {
    console.error("Error fetching goals:", error);
    return NextResponse.json({ error: "Failed to fetch goals" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: GoalBody;
  try {
    body = (await request.json()) as GoalBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { periodType, periodStart, dimension, dimensionValue, metric, targetValue } = body;

  if (!periodType || !periodStart || !dimension || !dimensionValue || !metric || targetValue === undefined) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  if (typeof targetValue !== "number" || isNaN(targetValue)) {
    return NextResponse.json({ error: "targetValue must be a number" }, { status: 400 });
  }

  const periodStartDate = new Date(periodStart);
  if (isNaN(periodStartDate.getTime())) {
    return NextResponse.json({ error: "Invalid periodStart date" }, { status: 400 });
  }

  try {
    const rows = await prisma.$queryRaw<GoalRow[]>(
      Prisma.sql`
        INSERT INTO goals (period_type, period_start, dimension, dimension_value, metric, target_value, created_at, updated_at)
        VALUES (${periodType}, ${periodStartDate}, ${dimension}, ${dimensionValue}, ${metric}, ${targetValue}, NOW(), NOW())
        ON CONFLICT (period_type, period_start, dimension, dimension_value, metric)
        DO UPDATE SET
          target_value = EXCLUDED.target_value,
          updated_at = NOW()
        RETURNING id, period_type, period_start, dimension, dimension_value, metric, target_value, created_at, updated_at
      `
    );

    const row = rows[0];
    if (!row) {
      throw new Error("No row returned from upsert");
    }

    return NextResponse.json({
      id: String(row.id),
      periodType: String(row.period_type),
      periodStart: row.period_start instanceof Date
        ? row.period_start.toISOString().split("T")[0]
        : String(row.period_start),
      dimension: String(row.dimension),
      dimensionValue: String(row.dimension_value),
      metric: String(row.metric),
      targetValue: Number(row.target_value),
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    });
  } catch (error) {
    console.error("Error upserting goal:", error);
    return NextResponse.json({ error: "Failed to save goal" }, { status: 500 });
  }
}

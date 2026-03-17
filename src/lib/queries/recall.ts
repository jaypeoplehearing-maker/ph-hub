import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { subMonths, startOfMonth, endOfMonth, format } from "date-fns";

type Filters = { location?: string; provider?: string; recallType?: string };

export type RecallKpis = {
  totalRecalled: number;
  booked: number;
  bookingRate: number;
  completed: number;
  showRate: number;
  openRecall: number;
};

export type RecallByType = {
  recallType: string;
  booked: number;
  completed: number;
  showRate: number;
  haRevenue: number;
  nonHaRevenue: number;
  totalRevenue: number;
}[];

export type RecallTrend = {
  month: string;
  recalled: number;
  booked: number;
  bookingRate: number;
}[];

export type RecallByClinic = {
  recallType: string;
  recalled: number;
  booked: number;
  bookingPct: number;
  completed: number;
  showPct: number;
  revenue: number;
}[];

type RawKpiRow = {
  total_recalled: unknown;
  booked: unknown;
  completed: unknown;
};

type RawByTypeRow = {
  recall_type: unknown;
  booked: unknown;
  completed: unknown;
  ha_revenue: unknown;
  non_ha_revenue: unknown;
};

type RawTrendRow = {
  month_trunc: unknown;
  recalled: unknown;
  booked: unknown;
};

type RawClinicRow = {
  recall_type: unknown;
  recalled: unknown;
  booked: unknown;
  completed: unknown;
  revenue: unknown;
};

export async function getRecallKpis(
  start: Date,
  end: Date,
  filters: Filters
): Promise<RecallKpis> {
  const rows = await prisma.$queryRaw<RawKpiRow[]>(
    Prisma.sql`
      WITH recalls AS (
        SELECT cr.client_id, cr.recall_date, cr.recall_type
        FROM client_recalls cr
        WHERE cr.recall_date >= ${start}
          AND cr.recall_date <= ${end}
          ${filters.recallType ? Prisma.sql`AND cr.recall_type ILIKE ${filters.recallType}` : Prisma.empty}
      ),
      attributed AS (
        SELECT DISTINCT r.client_id
        FROM recalls r
        JOIN events e ON e.client_id = r.client_id
          AND e.created_time >= r.recall_date
          AND e.start_time >= ${start}
          AND e.start_time <= ${end}
          ${filters.location ? Prisma.sql`AND e.location_name = ${filters.location}` : Prisma.empty}
          ${filters.provider ? Prisma.sql`AND e.practitioner = ${filters.provider}` : Prisma.empty}
      ),
      completed_set AS (
        SELECT DISTINCT r.client_id
        FROM recalls r
        JOIN events e ON e.client_id = r.client_id
          AND e.created_time >= r.recall_date
          AND e.start_time >= ${start}
          AND e.start_time <= ${end}
          AND e.status ILIKE 'Completed'
          ${filters.location ? Prisma.sql`AND e.location_name = ${filters.location}` : Prisma.empty}
          ${filters.provider ? Prisma.sql`AND e.practitioner = ${filters.provider}` : Prisma.empty}
      )
      SELECT
        (SELECT COUNT(DISTINCT client_id) FROM recalls) as total_recalled,
        (SELECT COUNT(*) FROM attributed) as booked,
        (SELECT COUNT(*) FROM completed_set) as completed
    `
  );

  const row = rows[0] ?? { total_recalled: 0, booked: 0, completed: 0 };
  const totalRecalled = Number(row.total_recalled);
  const booked = Number(row.booked);
  const completed = Number(row.completed);

  return {
    totalRecalled,
    booked,
    bookingRate: totalRecalled > 0 ? (booked / totalRecalled) * 100 : 0,
    completed,
    showRate: booked > 0 ? (completed / booked) * 100 : 0,
    openRecall: Math.max(0, totalRecalled - booked),
  };
}

export async function getRecallByType(
  start: Date,
  end: Date,
  filters: Filters
): Promise<RecallByType> {
  const rows = await prisma.$queryRaw<RawByTypeRow[]>(
    Prisma.sql`
      WITH recalls AS (
        SELECT cr.client_id, cr.recall_date, cr.recall_type
        FROM client_recalls cr
        WHERE cr.recall_date >= ${start}
          AND cr.recall_date <= ${end}
          ${filters.recallType ? Prisma.sql`AND cr.recall_type ILIKE ${filters.recallType}` : Prisma.empty}
      ),
      attributed_events AS (
        SELECT
          r.recall_type,
          e.client_id,
          e.event_type,
          e.status,
          e.order_id
        FROM recalls r
        JOIN events e ON e.client_id = r.client_id
          AND e.created_time >= r.recall_date
          AND e.start_time >= ${start}
          AND e.start_time <= ${end}
          ${filters.location ? Prisma.sql`AND e.location_name = ${filters.location}` : Prisma.empty}
          ${filters.provider ? Prisma.sql`AND e.practitioner = ${filters.provider}` : Prisma.empty}
      )
      SELECT
        ae.recall_type,
        COUNT(DISTINCT ae.client_id) as booked,
        COUNT(DISTINCT CASE WHEN ae.status ILIKE 'Completed' THEN ae.client_id END) as completed,
        COALESCE(SUM(CASE WHEN ili.item_type = 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as ha_revenue,
        COALESCE(SUM(CASE WHEN ili.item_type != 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as non_ha_revenue
      FROM attributed_events ae
      LEFT JOIN invoice_master im ON im.client_id = ae.client_id
        AND im.invoice_date >= ${start}
        AND im.invoice_date <= ${end}
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
      LEFT JOIN invoice_line_items ili ON ili.order_id = im.order_id
      GROUP BY ae.recall_type
      ORDER BY booked DESC
    `
  );

  return rows.map((row) => {
    const booked = Number(row.booked);
    const completed = Number(row.completed);
    const haRevenue = Number(row.ha_revenue);
    const nonHaRevenue = Number(row.non_ha_revenue);
    return {
      recallType: String(row.recall_type ?? "Unknown"),
      booked,
      completed,
      showRate: booked > 0 ? (completed / booked) * 100 : 0,
      haRevenue,
      nonHaRevenue,
      totalRevenue: haRevenue + nonHaRevenue,
    };
  });
}

export async function getRecallTrend(months = 12): Promise<RecallTrend> {
  const now = new Date();
  const trendStart = startOfMonth(subMonths(now, months - 1));
  const trendEnd = endOfMonth(now);

  const recallRows = await prisma.$queryRaw<{ month_trunc: unknown; cnt: unknown }[]>(
    Prisma.sql`
      SELECT
        date_trunc('month', cr.recall_date) as month_trunc,
        COUNT(DISTINCT cr.client_id) as cnt
      FROM client_recalls cr
      WHERE cr.recall_date >= ${trendStart}
        AND cr.recall_date <= ${trendEnd}
      GROUP BY date_trunc('month', cr.recall_date)
      ORDER BY month_trunc
    `
  );

  const bookedRows = await prisma.$queryRaw<RawTrendRow[]>(
    Prisma.sql`
      WITH recalls AS (
        SELECT cr.client_id, cr.recall_date
        FROM client_recalls cr
        WHERE cr.recall_date >= ${trendStart}
          AND cr.recall_date <= ${trendEnd}
      )
      SELECT
        date_trunc('month', e.start_time) as month_trunc,
        COUNT(DISTINCT r.client_id) as recalled,
        COUNT(DISTINCT e.client_id) as booked
      FROM recalls r
      JOIN events e ON e.client_id = r.client_id
        AND e.created_time >= r.recall_date
        AND e.start_time >= ${trendStart}
        AND e.start_time <= ${trendEnd}
      GROUP BY date_trunc('month', e.start_time)
      ORDER BY month_trunc
    `
  );

  const recallMap = new Map<string, number>();
  for (const row of recallRows) {
    const key = format(new Date(row.month_trunc as string), "yyyy-MM");
    recallMap.set(key, Number(row.cnt));
  }

  const bookedMap = new Map<string, number>();
  for (const row of bookedRows) {
    const key = format(new Date(row.month_trunc as string), "yyyy-MM");
    bookedMap.set(key, Number(row.booked));
  }

  const result: RecallTrend = [];
  for (let i = months - 1; i >= 0; i--) {
    const monthDate = startOfMonth(subMonths(now, i));
    const key = format(monthDate, "yyyy-MM");
    const recalled = recallMap.get(key) ?? 0;
    const booked = bookedMap.get(key) ?? 0;
    result.push({
      month: format(monthDate, "MMM yy"),
      recalled,
      booked,
      bookingRate: recalled > 0 ? (booked / recalled) * 100 : 0,
    });
  }

  return result;
}

export async function getRecallByClinic(
  start: Date,
  end: Date
): Promise<RecallByClinic> {
  const rows = await prisma.$queryRaw<RawClinicRow[]>(
    Prisma.sql`
      WITH recalls AS (
        SELECT cr.client_id, cr.recall_date, cr.recall_type
        FROM client_recalls cr
        WHERE cr.recall_date >= ${start}
          AND cr.recall_date <= ${end}
      ),
      attributed AS (
        SELECT
          r.recall_type,
          r.client_id as recalled_client,
          e.client_id as booked_client,
          e.status,
          im.order_id
        FROM recalls r
        LEFT JOIN events e ON e.client_id = r.client_id
          AND e.created_time >= r.recall_date
          AND e.start_time >= ${start}
          AND e.start_time <= ${end}
        LEFT JOIN invoice_master im ON im.client_id = e.client_id
          AND im.invoice_date >= ${start}
          AND im.invoice_date <= ${end}
      )
      SELECT
        a.recall_type,
        COUNT(DISTINCT a.recalled_client) as recalled,
        COUNT(DISTINCT a.booked_client) as booked,
        COUNT(DISTINCT CASE WHEN a.status ILIKE 'Completed' THEN a.booked_client END) as completed,
        COALESCE(SUM(ili.price - COALESCE(ili.discount,0)), 0) as revenue
      FROM attributed a
      LEFT JOIN invoice_line_items ili ON ili.order_id = a.order_id
      GROUP BY a.recall_type
      ORDER BY recalled DESC
    `
  );

  return rows.map((row) => {
    const recalled = Number(row.recalled);
    const booked = Number(row.booked);
    const completed = Number(row.completed);
    return {
      recallType: String(row.recall_type ?? "Unknown"),
      recalled,
      booked,
      bookingPct: recalled > 0 ? (booked / recalled) * 100 : 0,
      completed,
      showPct: booked > 0 ? (completed / booked) * 100 : 0,
      revenue: Number(row.revenue),
    };
  });
}

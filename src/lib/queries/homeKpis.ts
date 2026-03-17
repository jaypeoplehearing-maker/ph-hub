import { prisma } from "@/lib/prisma";
import {
  getYesterdayRange,
  getThisWeekRange,
  getMtdRange,
  getQtdRange,
  getYtdRange,
  getPriorPeriod,
  getSamePeriodLastYear,
} from "@/lib/utils/dateHelpers";
import { subMonths, startOfMonth, endOfMonth, format, subYears } from "date-fns";
import { Prisma } from "@prisma/client";

export type PeriodRevenue = {
  ha: number;
  nonHa: number;
  total: number;
  units: number;
};

export type KpiResult = {
  current: PeriodRevenue;
  prior: PeriodRevenue;
  pctChange: number;
};

type Filters = { location?: string; provider?: string };

type RawRevenueRow = {
  ha_revenue: unknown;
  non_ha_revenue: unknown;
  units: unknown;
};

export async function getRevenueForPeriod(
  start: Date,
  end: Date,
  filters: Filters
): Promise<PeriodRevenue> {
  const rows = await prisma.$queryRaw<RawRevenueRow[]>(
    Prisma.sql`
      SELECT
        COALESCE(SUM(CASE WHEN ili.item_type = 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as ha_revenue,
        COALESCE(SUM(CASE WHEN ili.item_type != 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as non_ha_revenue,
        COUNT(DISTINCT CASE WHEN ili.item_type = 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.order_id END) as units
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      WHERE im.invoice_date >= ${start}
        AND im.invoice_date <= ${end}
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
    `
  );

  const row = rows[0];
  const ha = Number(row?.ha_revenue ?? 0);
  const nonHa = Number(row?.non_ha_revenue ?? 0);
  const units = Number(row?.units ?? 0);

  return {
    ha,
    nonHa,
    total: ha + nonHa,
    units,
  };
}

function calcPctChange(current: number, prior: number): number {
  if (prior === 0) return current > 0 ? 100 : 0;
  return ((current - prior) / prior) * 100;
}

function kpiResult(current: PeriodRevenue, prior: PeriodRevenue): KpiResult {
  return {
    current,
    prior,
    pctChange: calcPctChange(current.total, prior.total),
  };
}

type MonthlyRow = {
  month_trunc: unknown;
  revenue: unknown;
};

export async function getHomeKpis(filters: Filters): Promise<{
  yesterday: KpiResult;
  thisWeek: KpiResult;
  mtd: KpiResult;
  qtd: KpiResult;
  ytd: KpiResult;
  last6Months: Array<{ month: string; current: number; prior: number }>;
  ninetyDayTrend: { revenue: KpiResult; units: KpiResult };
  dataThrough: Date | null;
}> {
  const yesterday = getYesterdayRange();
  const thisWeek = getThisWeekRange();
  const mtd = getMtdRange();
  const qtd = getQtdRange();
  const ytd = getYtdRange();

  const ninetyStart = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const ninetyEnd = new Date();
  const ninetyPrior = getPriorPeriod(ninetyStart, ninetyEnd);

  const [
    ydCurrent,
    ydPrior,
    wkCurrent,
    wkPrior,
    mtdCurrent,
    mtdPrior,
    qtdCurrent,
    qtdPrior,
    ytdCurrent,
    ytdPrior,
    ninetyRevCurrent,
    ninetyRevPrior,
  ] = await Promise.all([
    getRevenueForPeriod(yesterday.start, yesterday.end, filters),
    getRevenueForPeriod(
      ...([getPriorPeriod(yesterday.start, yesterday.end).start, getPriorPeriod(yesterday.start, yesterday.end).end] as [Date, Date]),
      filters
    ),
    getRevenueForPeriod(thisWeek.start, thisWeek.end, filters),
    getRevenueForPeriod(
      ...([getSamePeriodLastYear(thisWeek.start, thisWeek.end).start, getSamePeriodLastYear(thisWeek.start, thisWeek.end).end] as [Date, Date]),
      filters
    ),
    getRevenueForPeriod(mtd.start, mtd.end, filters),
    getRevenueForPeriod(
      ...([getSamePeriodLastYear(mtd.start, mtd.end).start, getSamePeriodLastYear(mtd.start, mtd.end).end] as [Date, Date]),
      filters
    ),
    getRevenueForPeriod(qtd.start, qtd.end, filters),
    getRevenueForPeriod(
      ...([getSamePeriodLastYear(qtd.start, qtd.end).start, getSamePeriodLastYear(qtd.start, qtd.end).end] as [Date, Date]),
      filters
    ),
    getRevenueForPeriod(ytd.start, ytd.end, filters),
    getRevenueForPeriod(
      ...([getSamePeriodLastYear(ytd.start, ytd.end).start, getSamePeriodLastYear(ytd.start, ytd.end).end] as [Date, Date]),
      filters
    ),
    getRevenueForPeriod(ninetyStart, ninetyEnd, filters),
    getRevenueForPeriod(ninetyPrior.start, ninetyPrior.end, filters),
  ]);

  // Last 6 months + same 6 months prior year
  const now = new Date();
  const monthStarts: Date[] = [];
  for (let i = 5; i >= 0; i--) {
    monthStarts.push(startOfMonth(subMonths(now, i)));
  }

  const monthlyCurrentRows = await prisma.$queryRaw<MonthlyRow[]>(
    Prisma.sql`
      SELECT
        date_trunc('month', im.invoice_date) as month_trunc,
        COALESCE(SUM(ili.price - COALESCE(ili.discount, 0)), 0) as revenue
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      WHERE im.invoice_date >= ${monthStarts[0]}
        AND im.invoice_date <= ${endOfMonth(monthStarts[5])}
        AND (im.returned IS NULL OR im.returned = false)
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
      GROUP BY date_trunc('month', im.invoice_date)
      ORDER BY month_trunc
    `
  );

  const priorYearStart = subYears(monthStarts[0], 1);
  const priorYearEnd = subYears(endOfMonth(monthStarts[5]), 1);

  const monthlyPriorRows = await prisma.$queryRaw<MonthlyRow[]>(
    Prisma.sql`
      SELECT
        date_trunc('month', im.invoice_date) as month_trunc,
        COALESCE(SUM(ili.price - COALESCE(ili.discount, 0)), 0) as revenue
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      WHERE im.invoice_date >= ${priorYearStart}
        AND im.invoice_date <= ${priorYearEnd}
        AND (im.returned IS NULL OR im.returned = false)
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
      GROUP BY date_trunc('month', im.invoice_date)
      ORDER BY month_trunc
    `
  );

  const currentMap = new Map<string, number>();
  for (const row of monthlyCurrentRows) {
    const d = new Date(row.month_trunc as string);
    currentMap.set(format(d, "yyyy-MM"), Number(row.revenue));
  }

  const priorMap = new Map<string, number>();
  for (const row of monthlyPriorRows) {
    const d = new Date(row.month_trunc as string);
    priorMap.set(format(d, "yyyy-MM"), Number(row.revenue));
  }

  const last6Months = monthStarts.map((ms) => {
    const key = format(ms, "yyyy-MM");
    const priorKey = format(subYears(ms, 1), "yyyy-MM");
    return {
      month: format(ms, "MMM"),
      current: currentMap.get(key) ?? 0,
      prior: priorMap.get(priorKey) ?? 0,
    };
  });

  // DataThrough: latest successful ingest run
  let dataThrough: Date | null = null;
  try {
    const ingest = await (prisma as unknown as Record<string, (args: unknown) => Promise<{ completedAt: Date } | null>>).ingestRun.findFirst({
      where: { status: "success" },
      orderBy: { completedAt: "desc" },
      select: { completedAt: true },
    } as unknown as never);
    if (ingest) {
      dataThrough = (ingest as { completedAt: Date }).completedAt;
    }
  } catch {
    dataThrough = null;
  }

  return {
    yesterday: kpiResult(ydCurrent, ydPrior),
    thisWeek: kpiResult(wkCurrent, wkPrior),
    mtd: kpiResult(mtdCurrent, mtdPrior),
    qtd: kpiResult(qtdCurrent, qtdPrior),
    ytd: kpiResult(ytdCurrent, ytdPrior),
    last6Months,
    ninetyDayTrend: {
      revenue: kpiResult(ninetyRevCurrent, ninetyRevPrior),
      units: {
        current: { ha: 0, nonHa: 0, total: ninetyRevCurrent.units, units: ninetyRevCurrent.units },
        prior: { ha: 0, nonHa: 0, total: ninetyRevPrior.units, units: ninetyRevPrior.units },
        pctChange: calcPctChange(ninetyRevCurrent.units, ninetyRevPrior.units),
      },
    },
    dataThrough,
  };
}

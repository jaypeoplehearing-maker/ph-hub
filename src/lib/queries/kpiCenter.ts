import { prisma } from "@/lib/prisma";
import {
  getMtdRange,
  getQtdRange,
  getYtdRange,
  getSamePeriodLastYear,
} from "@/lib/utils/dateHelpers";
import { Prisma } from "@prisma/client";
import { subMonths, startOfMonth, endOfMonth, format } from "date-fns";

type Filters = { location?: string; provider?: string };

export type KpiRow = {
  metric: string;
  actual: number;
  goal: number | null;
  vsLY: number | null;
  vsGoal: number | null;
  unit: "currency" | "number" | "percent";
};

type FlashData = {
  tab: "flash";
  rows: KpiRow[];
};

type LocationBreakdown = { location: string; revenue: number; units: number };
type ProviderBreakdown = { provider: string; revenue: number; units: number };
type MonthlyBreakdown = { month: string; revenue: number; units: number };

type SalesData = {
  tab: "sales";
  byLocation: LocationBreakdown[];
  byProvider: ProviderBreakdown[];
  byMonth: MonthlyBreakdown[];
};

type FunnelData = {
  tab: "funnel";
  opportunities: number;
  conversions: number;
  openOpps: number;
  missedOpps: number;
  conversionRate: number;
  priorYearConversionRate: number;
};

type EffectivenessData = {
  tab: "effectiveness";
  revPerHour: number;
  binauralRate: number;
  returnRate: number;
  priorRevPerHour: number;
  priorBinauralRate: number;
  priorReturnRate: number;
};

type ManagedCareData = {
  tab: "managed_care";
  rows: KpiRow[];
};

type PatientFlowData = {
  tab: "patient_flow";
  newPatients: number;
  existingPatients: number;
  totalAppointments: number;
  utilization: Array<{ location: string; scheduled: number; capacity: number; rate: number }>;
};

export type KpiCenterData =
  | FlashData
  | SalesData
  | FunnelData
  | EffectivenessData
  | ManagedCareData
  | PatientFlowData;

type RawRevRow = { total_revenue: unknown; ha_revenue: unknown; non_ha_revenue: unknown; units: unknown; conversions: unknown; opportunities: unknown };
type RawLocRow = { location: unknown; revenue: unknown; units: unknown };
type RawProvRow = { provider: unknown; revenue: unknown; units: unknown };
type RawMonthRow = { month_trunc: unknown; revenue: unknown; units: unknown };
type RawFunnelRow = { opportunities: unknown; conversions: unknown };
type RawEffRow = { rev_per_hour: unknown; binaural_rate: unknown; return_rate: unknown };
type RawMcRow = { plan_type: unknown; revenue: unknown; units: unknown };
type RawPfRow = { location: unknown; scheduled: unknown; capacity: unknown };
type RawNewPtRow = { new_patients: unknown; existing_patients: unknown };

async function getFlashData(filters: Filters): Promise<FlashData> {
  const mtd = getMtdRange();
  const qtd = getQtdRange();
  const ytd = getYtdRange();
  const mtdLY = getSamePeriodLastYear(mtd.start, mtd.end);
  const qtdLY = getSamePeriodLastYear(qtd.start, qtd.end);
  const ytdLY = getSamePeriodLastYear(ytd.start, ytd.end);

  async function fetchFlash(start: Date, end: Date): Promise<RawRevRow> {
    const rows = await prisma.$queryRaw<RawRevRow[]>(
      Prisma.sql`
        SELECT
          COALESCE(SUM(CASE WHEN (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as total_revenue,
          COALESCE(SUM(CASE WHEN ili.item_type = 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as ha_revenue,
          COALESCE(SUM(CASE WHEN ili.item_type != 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as non_ha_revenue,
          COUNT(DISTINCT CASE WHEN ili.item_type = 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.order_id END) as units,
          0 as opportunities,
          COUNT(DISTINCT CASE WHEN ili.item_type = 'ha' AND (im.returned IS NULL OR im.returned = false) THEN im.client_id END) as conversions
        FROM invoice_line_items ili
        JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
        WHERE im.invoice_date >= ${start} AND im.invoice_date <= ${end}
          ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
          ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
      `
    );
    return rows[0] ?? { total_revenue: 0, ha_revenue: 0, non_ha_revenue: 0, units: 0, opportunities: 0, conversions: 0 };
  }

  const [mtdCur, mtdLyCur, qtdCur, qtdLyCur, ytdCur, ytdLyCur] = await Promise.all([
    fetchFlash(mtd.start, mtd.end),
    fetchFlash(mtdLY.start, mtdLY.end),
    fetchFlash(qtd.start, qtd.end),
    fetchFlash(qtdLY.start, qtdLY.end),
    fetchFlash(ytd.start, ytd.end),
    fetchFlash(ytdLY.start, ytdLY.end),
  ]);

  function pct(cur: number, prior: number): number | null {
    if (prior === 0) return null;
    return ((cur - prior) / prior) * 100;
  }

  const rows: KpiRow[] = [
    {
      metric: "HA Revenue (MTD)",
      actual: Number(mtdCur.ha_revenue),
      goal: null,
      vsLY: pct(Number(mtdCur.ha_revenue), Number(mtdLyCur.ha_revenue)),
      vsGoal: null,
      unit: "currency",
    },
    {
      metric: "HA Revenue (QTD)",
      actual: Number(qtdCur.ha_revenue),
      goal: null,
      vsLY: pct(Number(qtdCur.ha_revenue), Number(qtdLyCur.ha_revenue)),
      vsGoal: null,
      unit: "currency",
    },
    {
      metric: "HA Revenue (YTD)",
      actual: Number(ytdCur.ha_revenue),
      goal: null,
      vsLY: pct(Number(ytdCur.ha_revenue), Number(ytdLyCur.ha_revenue)),
      vsGoal: null,
      unit: "currency",
    },
    {
      metric: "Non-HA Revenue (MTD)",
      actual: Number(mtdCur.non_ha_revenue),
      goal: null,
      vsLY: pct(Number(mtdCur.non_ha_revenue), Number(mtdLyCur.non_ha_revenue)),
      vsGoal: null,
      unit: "currency",
    },
    {
      metric: "Non-HA Revenue (QTD)",
      actual: Number(qtdCur.non_ha_revenue),
      goal: null,
      vsLY: pct(Number(qtdCur.non_ha_revenue), Number(qtdLyCur.non_ha_revenue)),
      vsGoal: null,
      unit: "currency",
    },
    {
      metric: "Non-HA Revenue (YTD)",
      actual: Number(ytdCur.non_ha_revenue),
      goal: null,
      vsLY: pct(Number(ytdCur.non_ha_revenue), Number(ytdLyCur.non_ha_revenue)),
      vsGoal: null,
      unit: "currency",
    },
    {
      metric: "Total Revenue (MTD)",
      actual: Number(mtdCur.total_revenue),
      goal: null,
      vsLY: pct(Number(mtdCur.total_revenue), Number(mtdLyCur.total_revenue)),
      vsGoal: null,
      unit: "currency",
    },
    {
      metric: "Total Revenue (QTD)",
      actual: Number(qtdCur.total_revenue),
      goal: null,
      vsLY: pct(Number(qtdCur.total_revenue), Number(qtdLyCur.total_revenue)),
      vsGoal: null,
      unit: "currency",
    },
    {
      metric: "Total Revenue (YTD)",
      actual: Number(ytdCur.total_revenue),
      goal: null,
      vsLY: pct(Number(ytdCur.total_revenue), Number(ytdLyCur.total_revenue)),
      vsGoal: null,
      unit: "currency",
    },
    {
      metric: "HA Units (MTD)",
      actual: Number(mtdCur.units),
      goal: null,
      vsLY: pct(Number(mtdCur.units), Number(mtdLyCur.units)),
      vsGoal: null,
      unit: "number",
    },
    {
      metric: "HA Units (QTD)",
      actual: Number(qtdCur.units),
      goal: null,
      vsLY: pct(Number(qtdCur.units), Number(qtdLyCur.units)),
      vsGoal: null,
      unit: "number",
    },
    {
      metric: "HA Units (YTD)",
      actual: Number(ytdCur.units),
      goal: null,
      vsLY: pct(Number(ytdCur.units), Number(ytdLyCur.units)),
      vsGoal: null,
      unit: "number",
    },
    {
      metric: "Conversions (MTD)",
      actual: Number(mtdCur.conversions),
      goal: null,
      vsLY: pct(Number(mtdCur.conversions), Number(mtdLyCur.conversions)),
      vsGoal: null,
      unit: "number",
    },
    {
      metric: "Opportunities (MTD)",
      actual: Number(mtdCur.opportunities),
      goal: null,
      vsLY: pct(Number(mtdCur.opportunities), Number(mtdLyCur.opportunities)),
      vsGoal: null,
      unit: "number",
    },
    {
      metric: "Booking Rate (MTD)",
      actual:
        Number(mtdCur.opportunities) > 0
          ? (Number(mtdCur.conversions) / Number(mtdCur.opportunities)) * 100
          : 0,
      goal: null,
      vsLY: null,
      vsGoal: null,
      unit: "percent",
    },
  ];

  return { tab: "flash", rows };
}

async function getSalesData(filters: Filters): Promise<SalesData> {
  const now = new Date();
  const sixMonthsAgo = startOfMonth(subMonths(now, 5));
  const ytd = getYtdRange();

  const locationRows = await prisma.$queryRaw<RawLocRow[]>(
    Prisma.sql`
      SELECT
        im.location,
        COALESCE(SUM(ili.price - COALESCE(ili.discount, 0)), 0) as revenue,
        COUNT(DISTINCT CASE WHEN ili.item_type = 'ha' THEN ili.order_id END) as units
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      WHERE im.invoice_date >= ${ytd.start}
        AND im.invoice_date <= ${ytd.end}
        AND (im.returned IS NULL OR im.returned = false)
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
      GROUP BY im.location
      ORDER BY revenue DESC
    `
  );

  const providerRows = await prisma.$queryRaw<RawProvRow[]>(
    Prisma.sql`
      SELECT
        im.provider,
        COALESCE(SUM(ili.price - COALESCE(ili.discount, 0)), 0) as revenue,
        COUNT(DISTINCT CASE WHEN ili.item_type = 'ha' THEN ili.order_id END) as units
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      WHERE im.invoice_date >= ${ytd.start}
        AND im.invoice_date <= ${ytd.end}
        AND (im.returned IS NULL OR im.returned = false)
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
      GROUP BY im.provider
      ORDER BY revenue DESC
    `
  );

  const monthlyRows = await prisma.$queryRaw<RawMonthRow[]>(
    Prisma.sql`
      SELECT
        date_trunc('month', im.invoice_date) as month_trunc,
        COALESCE(SUM(ili.price - COALESCE(ili.discount, 0)), 0) as revenue,
        COUNT(DISTINCT CASE WHEN ili.item_type = 'ha' THEN ili.order_id END) as units
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      WHERE im.invoice_date >= ${sixMonthsAgo}
        AND im.invoice_date <= ${now}
        AND (im.returned IS NULL OR im.returned = false)
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
      GROUP BY date_trunc('month', im.invoice_date)
      ORDER BY month_trunc
    `
  );

  return {
    tab: "sales",
    byLocation: locationRows.map((r) => ({
      location: String(r.location ?? "Unknown"),
      revenue: Number(r.revenue),
      units: Number(r.units),
    })),
    byProvider: providerRows.map((r) => ({
      provider: String(r.provider ?? "Unknown"),
      revenue: Number(r.revenue),
      units: Number(r.units),
    })),
    byMonth: monthlyRows.map((r) => ({
      month: format(new Date(r.month_trunc as string), "MMM yyyy"),
      revenue: Number(r.revenue),
      units: Number(r.units),
    })),
  };
}

async function getFunnelData(filters: Filters): Promise<FunnelData> {
  const mtd = getMtdRange();
  const mtdLY = getSamePeriodLastYear(mtd.start, mtd.end);

  const funnelRows = await prisma.$queryRaw<RawFunnelRow[]>(
    Prisma.sql`
      SELECT
        COUNT(DISTINCT CASE WHEN e.sales_opportunity = true THEN e.client_id END) as opportunities,
        COUNT(DISTINCT CASE WHEN e.sales_opportunity = true AND EXISTS (
          SELECT 1 FROM invoice_master im2
          JOIN invoice_line_items ili2 ON im2.order_id = ili2.order_id AND im2.branch_id = ili2.branch_id
          WHERE im2.client_id = e.client_id
            AND ili2.item_type = 'ha'
            AND im2.invoice_date BETWEEN e.start_time AND e.start_time + INTERVAL '90 days'
        ) THEN e.client_id END) as conversions
      FROM events e
      WHERE e.start_time >= ${mtd.start} AND e.start_time <= ${mtd.end}
        ${filters.location ? Prisma.sql`AND e.location_name = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND e.practitioner = ${filters.provider}` : Prisma.empty}
    `
  );

  const lyFunnelRows = await prisma.$queryRaw<RawFunnelRow[]>(
    Prisma.sql`
      SELECT
        COUNT(DISTINCT CASE WHEN e.sales_opportunity = true THEN e.client_id END) as opportunities,
        COUNT(DISTINCT CASE WHEN e.sales_opportunity = true AND EXISTS (
          SELECT 1 FROM invoice_master im2
          JOIN invoice_line_items ili2 ON im2.order_id = ili2.order_id AND im2.branch_id = ili2.branch_id
          WHERE im2.client_id = e.client_id
            AND ili2.item_type = 'ha'
            AND im2.invoice_date BETWEEN e.start_time AND e.start_time + INTERVAL '90 days'
        ) THEN e.client_id END) as conversions
      FROM events e
      WHERE e.start_time >= ${mtdLY.start} AND e.start_time <= ${mtdLY.end}
        ${filters.location ? Prisma.sql`AND e.location_name = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND e.practitioner = ${filters.provider}` : Prisma.empty}
    `
  );

  const cur = funnelRows[0] ?? { opportunities: 0, conversions: 0 };
  const ly = lyFunnelRows[0] ?? { opportunities: 0, conversions: 0 };

  const opportunities = Number(cur.opportunities);
  const conversions = Number(cur.conversions);
  const lyOpps = Number(ly.opportunities);
  const lyConversions = Number(ly.conversions);

  const openOpps = opportunities - conversions;
  const missedOpps = Math.max(0, openOpps);
  const conversionRate = opportunities > 0 ? (conversions / opportunities) * 100 : 0;
  const priorYearConversionRate = lyOpps > 0 ? (lyConversions / lyOpps) * 100 : 0;

  return {
    tab: "funnel",
    opportunities,
    conversions,
    openOpps,
    missedOpps,
    conversionRate,
    priorYearConversionRate,
  };
}

async function getEffectivenessData(filters: Filters): Promise<EffectivenessData> {
  const mtd = getMtdRange();
  const mtdLY = getSamePeriodLastYear(mtd.start, mtd.end);

  async function fetchEff(start: Date, end: Date): Promise<RawEffRow> {
    const rows = await prisma.$queryRaw<RawEffRow[]>(
      Prisma.sql`
        SELECT
          0 as rev_per_hour,
          CASE WHEN COUNT(DISTINCT im.order_id) > 0
            THEN COUNT(DISTINCT CASE WHEN ili.ha_side = 'B' THEN im.order_id END)::float / COUNT(DISTINCT im.order_id)
            ELSE 0 END as binaural_rate,
          CASE WHEN COUNT(DISTINCT im.order_id) > 0
            THEN COUNT(DISTINCT CASE WHEN im.returned = true THEN im.order_id END)::float / COUNT(DISTINCT im.order_id)
            ELSE 0 END as return_rate
        FROM invoice_line_items ili
        JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
        WHERE im.invoice_date >= ${start} AND im.invoice_date <= ${end}
          AND ili.item_type = 'ha'
          ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
          ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
      `
    );
    return rows[0] ?? { rev_per_hour: 0, binaural_rate: 0, return_rate: 0 };
  }

  const [cur, ly] = await Promise.all([
    fetchEff(mtd.start, mtd.end),
    fetchEff(mtdLY.start, mtdLY.end),
  ]);

  return {
    tab: "effectiveness",
    revPerHour: Number(cur.rev_per_hour),
    binauralRate: Number(cur.binaural_rate) * 100,
    returnRate: Number(cur.return_rate) * 100,
    priorRevPerHour: Number(ly.rev_per_hour),
    priorBinauralRate: Number(ly.binaural_rate) * 100,
    priorReturnRate: Number(ly.return_rate) * 100,
  };
}

async function getManagedCareData(filters: Filters): Promise<ManagedCareData> {
  const mtd = getMtdRange();
  const mtdLY = getSamePeriodLastYear(mtd.start, mtd.end);

  const rows = await prisma.$queryRaw<RawMcRow[]>(
    Prisma.sql`
      SELECT
        COALESCE(im.referrer_type, 'Other') as plan_type,
        COALESCE(SUM(ili.price - COALESCE(ili.discount, 0)), 0) as revenue,
        COUNT(DISTINCT CASE WHEN ili.item_type = 'ha' THEN ili.order_id END) as units
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      WHERE im.invoice_date >= ${mtd.start} AND im.invoice_date <= ${mtd.end}
        AND (im.returned IS NULL OR im.returned = false)
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
      GROUP BY COALESCE(im.referrer_type, 'Other')
      ORDER BY revenue DESC
    `
  );

  const lyRows = await prisma.$queryRaw<RawMcRow[]>(
    Prisma.sql`
      SELECT
        COALESCE(im.referrer_type, 'Other') as plan_type,
        COALESCE(SUM(ili.price - COALESCE(ili.discount, 0)), 0) as revenue,
        COUNT(DISTINCT CASE WHEN ili.item_type = 'ha' THEN ili.order_id END) as units
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      WHERE im.invoice_date >= ${mtdLY.start} AND im.invoice_date <= ${mtdLY.end}
        AND (im.returned IS NULL OR im.returned = false)
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
      GROUP BY COALESCE(im.referrer_type, 'Other')
      ORDER BY revenue DESC
    `
  );

  const lyMap = new Map<string, number>();
  for (const r of lyRows) {
    lyMap.set(String(r.plan_type ?? "Unknown"), Number(r.revenue));
  }

  const kpiRows: KpiRow[] = rows.map((r) => {
    const planType = String(r.plan_type ?? "Unknown");
    const actual = Number(r.revenue);
    const lyRevenue = lyMap.get(planType) ?? 0;
    const vsLY = lyRevenue > 0 ? ((actual - lyRevenue) / lyRevenue) * 100 : null;
    return {
      metric: planType,
      actual,
      goal: null,
      vsLY,
      vsGoal: null,
      unit: "currency" as const,
    };
  });

  return { tab: "managed_care", rows: kpiRows };
}

async function getPatientFlowData(filters: Filters): Promise<PatientFlowData> {
  const mtd = getMtdRange();

  const newPtRows = await prisma.$queryRaw<RawNewPtRow[]>(
    Prisma.sql`
      SELECT
        COUNT(DISTINCT CASE WHEN e.client_id IN (
          SELECT client_id FROM events GROUP BY client_id HAVING MIN(start_time) >= ${mtd.start}
        ) THEN e.client_id END) as new_patients,
        COUNT(DISTINCT CASE WHEN e.client_id NOT IN (
          SELECT client_id FROM events GROUP BY client_id HAVING MIN(start_time) >= ${mtd.start}
        ) THEN e.client_id END) as existing_patients
      FROM events e
      WHERE e.start_time >= ${mtd.start} AND e.start_time <= ${mtd.end}
        ${filters.location ? Prisma.sql`AND e.location_name = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND e.practitioner = ${filters.provider}` : Prisma.empty}
    `
  );

  const pfRows = await prisma.$queryRaw<RawPfRow[]>(
    Prisma.sql`
      SELECT
        e.location_name as location,
        COUNT(*) as scheduled,
        100 as capacity
      FROM events e
      WHERE e.start_time >= ${mtd.start} AND e.start_time <= ${mtd.end}
        ${filters.location ? Prisma.sql`AND e.location_name = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND e.practitioner = ${filters.provider}` : Prisma.empty}
      GROUP BY e.location_name
      ORDER BY scheduled DESC
    `
  );

  const ptRow = newPtRows[0] ?? { new_patients: 0, existing_patients: 0 };
  const newPatients = Number(ptRow.new_patients);
  const existingPatients = Number(ptRow.existing_patients);
  const total = newPatients + existingPatients;

  return {
    tab: "patient_flow",
    newPatients,
    existingPatients,
    totalAppointments: total,
    utilization: pfRows.map((r) => {
      const scheduled = Number(r.scheduled);
      const capacity = Number(r.capacity) || 1;
      return {
        location: String(r.location ?? "Unknown"),
        scheduled,
        capacity,
        rate: (scheduled / capacity) * 100,
      };
    }),
  };
}

export async function getKpiCenterData(
  filters: Filters,
  tab: "flash" | "sales" | "funnel" | "effectiveness" | "managed_care" | "patient_flow"
): Promise<KpiCenterData> {
  switch (tab) {
    case "flash":
      return getFlashData(filters);
    case "sales":
      return getSalesData(filters);
    case "funnel":
      return getFunnelData(filters);
    case "effectiveness":
      return getEffectivenessData(filters);
    case "managed_care":
      return getManagedCareData(filters);
    case "patient_flow":
      return getPatientFlowData(filters);
  }
}

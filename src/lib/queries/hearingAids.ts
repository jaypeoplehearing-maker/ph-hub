import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { getMtdRange, getYtdRange } from "@/lib/utils/dateHelpers";
import { subMonths } from "date-fns";

type Filters = {
  location?: string;
  provider?: string;
  manufacturer?: string;
  techLevel?: string;
  periodStart?: Date;
  periodEnd?: Date;
  aspMin?: number;
  aspMax?: number;
};

export type ManufacturerUnit = {
  name: string;
  value: number;
  pct: number;
};

export type ModelUnit = {
  name: string;
  units: number;
  revenue: number;
  asp: number;
};

export type TechLevelUnit = {
  name: string;
  value: number;
};

export type HearingAidsKpis = {
  netUnits: number;
  returnRate: number;
  monthlyUnits: number;
  asp: number;
  grossUnits: number;
};

export type HearingAidsData = {
  unitsByManufacturer: ManufacturerUnit[];
  unitsByModel: ModelUnit[];
  unitsByTechLevel: TechLevelUnit[];
  kpis: HearingAidsKpis;
};

type RawMfrRow = { manufacturer: unknown; units: unknown };
type RawModelRow = { model_name: unknown; units: unknown; revenue: unknown };
type RawTechRow = { tech_level: unknown; units: unknown };
type RawKpiRow = {
  gross_units: unknown;
  returned_units: unknown;
  total_revenue: unknown;
};

export async function getHearingAidsData(
  filters: Filters
): Promise<HearingAidsData> {
  const ytd = getYtdRange();
  const periodStart = filters.periodStart ?? ytd.start;
  const periodEnd = filters.periodEnd ?? ytd.end;

  const mfrRows = await prisma.$queryRaw<RawMfrRow[]>(
    Prisma.sql`
      SELECT
        COALESCE(ham.manufacturer, 'Unknown') as manufacturer,
        COUNT(DISTINCT CASE WHEN (im.returned IS NULL OR im.returned = false) THEN ili.order_id END) as units
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      LEFT JOIN hearing_aid_models ham ON ili.catalog_no = ham.catalog_no
      WHERE ili.item_type = 'ha'
        AND im.invoice_date >= ${periodStart}
        AND im.invoice_date <= ${periodEnd}
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
        ${filters.manufacturer ? Prisma.sql`AND ham.manufacturer = ${filters.manufacturer}` : Prisma.empty}
        ${filters.techLevel ? Prisma.sql`AND ham.tech_level = ${filters.techLevel}` : Prisma.empty}
      GROUP BY COALESCE(ham.manufacturer, 'Unknown')
      ORDER BY units DESC
    `
  );

  const totalMfrUnits = mfrRows.reduce((s, r) => s + Number(r.units), 0);
  const unitsByManufacturer: ManufacturerUnit[] = mfrRows.map((r) => {
    const value = Number(r.units);
    return {
      name: String(r.manufacturer),
      value,
      pct: totalMfrUnits > 0 ? (value / totalMfrUnits) * 100 : 0,
    };
  });

  const modelRows = await prisma.$queryRaw<RawModelRow[]>(
    Prisma.sql`
      SELECT
        COALESCE(ham.model_name, ili.catalog_no, 'Unknown') as model_name,
        COUNT(DISTINCT CASE WHEN (im.returned IS NULL OR im.returned = false) THEN ili.order_id END) as units,
        COALESCE(SUM(CASE WHEN (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount, 0) ELSE 0 END), 0) as revenue
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      LEFT JOIN hearing_aid_models ham ON ili.catalog_no = ham.catalog_no
      WHERE ili.item_type = 'ha'
        AND im.invoice_date >= ${periodStart}
        AND im.invoice_date <= ${periodEnd}
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
        ${filters.manufacturer ? Prisma.sql`AND ham.manufacturer = ${filters.manufacturer}` : Prisma.empty}
        ${filters.techLevel ? Prisma.sql`AND ham.tech_level = ${filters.techLevel}` : Prisma.empty}
        ${filters.aspMin !== undefined ? Prisma.sql`AND (ili.price - COALESCE(ili.discount,0)) >= ${filters.aspMin}` : Prisma.empty}
        ${filters.aspMax !== undefined ? Prisma.sql`AND (ili.price - COALESCE(ili.discount,0)) <= ${filters.aspMax}` : Prisma.empty}
      GROUP BY COALESCE(ham.model_name, ili.catalog_no, 'Unknown')
      ORDER BY units DESC
      LIMIT 20
    `
  );

  const unitsByModel: ModelUnit[] = modelRows.map((r) => {
    const units = Number(r.units);
    const revenue = Number(r.revenue);
    return {
      name: String(r.model_name),
      units,
      revenue,
      asp: units > 0 ? revenue / units : 0,
    };
  });

  const techRows = await prisma.$queryRaw<RawTechRow[]>(
    Prisma.sql`
      SELECT
        COALESCE(ham.tech_level, 'Unclassified') as tech_level,
        COUNT(DISTINCT CASE WHEN (im.returned IS NULL OR im.returned = false) THEN ili.order_id END) as units
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      LEFT JOIN hearing_aid_models ham ON ili.catalog_no = ham.catalog_no
      WHERE ili.item_type = 'ha'
        AND im.invoice_date >= ${periodStart}
        AND im.invoice_date <= ${periodEnd}
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
        ${filters.manufacturer ? Prisma.sql`AND ham.manufacturer = ${filters.manufacturer}` : Prisma.empty}
      GROUP BY COALESCE(ham.tech_level, 'Unclassified')
      ORDER BY units DESC
    `
  );

  const unitsByTechLevel: TechLevelUnit[] = techRows.map((r) => ({
    name: String(r.tech_level),
    value: Number(r.units),
  }));

  const kpiRows = await prisma.$queryRaw<RawKpiRow[]>(
    Prisma.sql`
      SELECT
        COUNT(DISTINCT ili.order_id) as gross_units,
        COUNT(DISTINCT CASE WHEN im.returned = true THEN ili.order_id END) as returned_units,
        COALESCE(SUM(CASE WHEN (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as total_revenue
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      LEFT JOIN hearing_aid_models ham ON ili.catalog_no = ham.catalog_no
      WHERE ili.item_type = 'ha'
        AND im.invoice_date >= ${periodStart}
        AND im.invoice_date <= ${periodEnd}
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
        ${filters.manufacturer ? Prisma.sql`AND ham.manufacturer = ${filters.manufacturer}` : Prisma.empty}
        ${filters.techLevel ? Prisma.sql`AND ham.tech_level = ${filters.techLevel}` : Prisma.empty}
    `
  );

  const kRow = kpiRows[0] ?? { gross_units: 0, returned_units: 0, total_revenue: 0 };
  const grossUnits = Number(kRow.gross_units);
  const returnedUnits = Number(kRow.returned_units);
  const netUnits = grossUnits - returnedUnits;
  const totalRevenue = Number(kRow.total_revenue);

  // Monthly units: average monthly over the period
  const mtd = getMtdRange();
  const monthlyStart = subMonths(mtd.start, 1);
  const monthlyKpiRows = await prisma.$queryRaw<{ units: unknown }[]>(
    Prisma.sql`
      SELECT COUNT(DISTINCT CASE WHEN (im.returned IS NULL OR im.returned = false) THEN ili.order_id END) as units
      FROM invoice_line_items ili
      JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
      WHERE ili.item_type = 'ha'
        AND im.invoice_date >= ${monthlyStart}
        AND im.invoice_date < ${mtd.start}
        ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
    `
  );
  const monthlyUnits = Number(monthlyKpiRows[0]?.units ?? 0);

  return {
    unitsByManufacturer,
    unitsByModel,
    unitsByTechLevel,
    kpis: {
      netUnits,
      returnRate: grossUnits > 0 ? (returnedUnits / grossUnits) * 100 : 0,
      monthlyUnits,
      asp: netUnits > 0 ? totalRevenue / netUnits : 0,
      grossUnits,
    },
  };
}

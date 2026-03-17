import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { startOfMonth, endOfMonth, subYears } from "date-fns";

type Filters = { location?: string; provider?: string };

export type MonthlyRecapData = {
  revenue: {
    ha: number;
    nonHa: number;
    total: number;
    haLY: number;
    nonHaLY: number;
    totalLY: number;
  };
  patients: {
    new: number;
    existing: number;
    total: number;
  };
  appointments: {
    opportunities: number;
    booked: number;
    completed: number;
    converted: number;
  };
  byClinic: { clinic: string; revenue: number; revenueLY: number }[];
  funnel: { stage: string; new: number; existing: number }[];
};

type RawRevenueRow = {
  ha_revenue: unknown;
  non_ha_revenue: unknown;
};

type RawPatientRow = {
  new_patients: unknown;
  existing_patients: unknown;
  total_patients: unknown;
};

type RawFunnelRow = {
  opportunities_new: unknown;
  opportunities_existing: unknown;
  booked_new: unknown;
  booked_existing: unknown;
  completed_new: unknown;
  completed_existing: unknown;
  converted_new: unknown;
  converted_existing: unknown;
};

type RawClinicRow = {
  clinic: unknown;
  revenue: unknown;
};

export async function getMonthlyRecapData(
  year: number,
  month: number,
  filters: Filters
): Promise<MonthlyRecapData> {
  const monthDate = new Date(year, month - 1, 1);
  const start = startOfMonth(monthDate);
  const end = endOfMonth(monthDate);
  const startLY = subYears(start, 1);
  const endLY = subYears(end, 1);

  // Revenue – current month
  const [revenueRows, revenueLYRows, patientRows, funnelRows, clinicRows, clinicLYRows] =
    await Promise.all([
      prisma.$queryRaw<RawRevenueRow[]>(
        Prisma.sql`
          SELECT
            COALESCE(SUM(CASE WHEN ili.item_type = 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as ha_revenue,
            COALESCE(SUM(CASE WHEN ili.item_type != 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as non_ha_revenue
          FROM invoice_line_items ili
          JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
          WHERE im.invoice_date >= ${start}
            AND im.invoice_date <= ${end}
            ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
            ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
        `
      ),
      // Revenue – last year same month
      prisma.$queryRaw<RawRevenueRow[]>(
        Prisma.sql`
          SELECT
            COALESCE(SUM(CASE WHEN ili.item_type = 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as ha_revenue,
            COALESCE(SUM(CASE WHEN ili.item_type != 'ha' AND (im.returned IS NULL OR im.returned = false) THEN ili.price - COALESCE(ili.discount,0) ELSE 0 END), 0) as non_ha_revenue
          FROM invoice_line_items ili
          JOIN invoice_master im ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
          WHERE im.invoice_date >= ${startLY}
            AND im.invoice_date <= ${endLY}
            ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
            ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
        `
      ),
      // Patients – new vs existing based on first-ever event
      prisma.$queryRaw<RawPatientRow[]>(
        Prisma.sql`
          WITH first_visits AS (
            SELECT client_id, MIN(start_time) as first_visit_date
            FROM events
            GROUP BY client_id
          )
          SELECT
            COUNT(DISTINCT CASE WHEN fv.first_visit_date >= ${start} AND fv.first_visit_date <= ${end} THEN e.client_id END) as new_patients,
            COUNT(DISTINCT CASE WHEN fv.first_visit_date < ${start} THEN e.client_id END) as existing_patients,
            COUNT(DISTINCT e.client_id) as total_patients
          FROM events e
          JOIN first_visits fv ON e.client_id = fv.client_id
          WHERE e.start_time >= ${start}
            AND e.start_time <= ${end}
            ${filters.location ? Prisma.sql`AND e.location_name = ${filters.location}` : Prisma.empty}
            ${filters.provider ? Prisma.sql`AND e.practitioner = ${filters.provider}` : Prisma.empty}
        `
      ),
      // Funnel – opportunities / booked / completed / converted (HA sale), split new vs existing
      prisma.$queryRaw<RawFunnelRow[]>(
        Prisma.sql`
          WITH first_visits AS (
            SELECT client_id, MIN(start_time) as first_visit_date
            FROM events
            GROUP BY client_id
          ),
          period_events AS (
            SELECT
              e.client_id,
              e.status,
              CASE WHEN fv.first_visit_date >= ${start} AND fv.first_visit_date <= ${end} THEN 'new' ELSE 'existing' END as patient_type
            FROM events e
            JOIN first_visits fv ON e.client_id = fv.client_id
            WHERE e.start_time >= ${start}
              AND e.start_time <= ${end}
              ${filters.location ? Prisma.sql`AND e.location_name = ${filters.location}` : Prisma.empty}
              ${filters.provider ? Prisma.sql`AND e.practitioner = ${filters.provider}` : Prisma.empty}
          ),
          ha_clients AS (
            SELECT DISTINCT im.client_id
            FROM invoice_master im
            JOIN invoice_line_items ili ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
            WHERE im.invoice_date >= ${start}
              AND im.invoice_date <= ${end}
              AND ili.item_type = 'ha'
              AND (im.returned IS NULL OR im.returned = false)
              ${filters.location ? Prisma.sql`AND im.location = ${filters.location}` : Prisma.empty}
              ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
          )
          SELECT
            COUNT(DISTINCT CASE WHEN pe.patient_type = 'new' THEN pe.client_id END) as opportunities_new,
            COUNT(DISTINCT CASE WHEN pe.patient_type = 'existing' THEN pe.client_id END) as opportunities_existing,
            COUNT(DISTINCT CASE WHEN pe.patient_type = 'new' AND (pe.status ILIKE 'Booked' OR pe.status ILIKE 'Completed') THEN pe.client_id END) as booked_new,
            COUNT(DISTINCT CASE WHEN pe.patient_type = 'existing' AND (pe.status ILIKE 'Booked' OR pe.status ILIKE 'Completed') THEN pe.client_id END) as booked_existing,
            COUNT(DISTINCT CASE WHEN pe.patient_type = 'new' AND pe.status ILIKE 'Completed' THEN pe.client_id END) as completed_new,
            COUNT(DISTINCT CASE WHEN pe.patient_type = 'existing' AND pe.status ILIKE 'Completed' THEN pe.client_id END) as completed_existing,
            COUNT(DISTINCT CASE WHEN pe.patient_type = 'new' AND hc.client_id IS NOT NULL THEN pe.client_id END) as converted_new,
            COUNT(DISTINCT CASE WHEN pe.patient_type = 'existing' AND hc.client_id IS NOT NULL THEN pe.client_id END) as converted_existing
          FROM period_events pe
          LEFT JOIN ha_clients hc ON hc.client_id = pe.client_id
        `
      ),
      // Revenue by clinic – current month
      prisma.$queryRaw<RawClinicRow[]>(
        Prisma.sql`
          SELECT
            im.location as clinic,
            COALESCE(SUM(ili.price - COALESCE(ili.discount,0)), 0) as revenue
          FROM invoice_master im
          JOIN invoice_line_items ili ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
          WHERE im.invoice_date >= ${start}
            AND im.invoice_date <= ${end}
            AND (im.returned IS NULL OR im.returned = false)
            ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
          GROUP BY im.location
          ORDER BY revenue DESC
        `
      ),
      // Revenue by clinic – last year
      prisma.$queryRaw<RawClinicRow[]>(
        Prisma.sql`
          SELECT
            im.location as clinic,
            COALESCE(SUM(ili.price - COALESCE(ili.discount,0)), 0) as revenue
          FROM invoice_master im
          JOIN invoice_line_items ili ON ili.order_id = im.order_id AND ili.branch_id = im.branch_id
          WHERE im.invoice_date >= ${startLY}
            AND im.invoice_date <= ${endLY}
            AND (im.returned IS NULL OR im.returned = false)
            ${filters.provider ? Prisma.sql`AND im.provider = ${filters.provider}` : Prisma.empty}
          GROUP BY im.location
          ORDER BY revenue DESC
        `
      ),
    ]);

  // Revenue
  const rev = revenueRows[0] ?? { ha_revenue: 0, non_ha_revenue: 0 };
  const revLY = revenueLYRows[0] ?? { ha_revenue: 0, non_ha_revenue: 0 };
  const ha = Number(rev.ha_revenue);
  const nonHa = Number(rev.non_ha_revenue);
  const haLY = Number(revLY.ha_revenue);
  const nonHaLY = Number(revLY.non_ha_revenue);

  // Patients
  const pat = patientRows[0] ?? {
    new_patients: 0,
    existing_patients: 0,
    total_patients: 0,
  };

  // Funnel
  const f = funnelRows[0] ?? {
    opportunities_new: 0,
    opportunities_existing: 0,
    booked_new: 0,
    booked_existing: 0,
    completed_new: 0,
    completed_existing: 0,
    converted_new: 0,
    converted_existing: 0,
  };

  const oppNew = Number(f.opportunities_new);
  const oppExisting = Number(f.opportunities_existing);
  const bookedNew = Number(f.booked_new);
  const bookedExisting = Number(f.booked_existing);
  const completedNew = Number(f.completed_new);
  const completedExisting = Number(f.completed_existing);
  const convertedNew = Number(f.converted_new);
  const convertedExisting = Number(f.converted_existing);

  // By clinic – merge current and LY
  const lyMap = new Map<string, number>();
  for (const row of clinicLYRows) {
    lyMap.set(String(row.clinic ?? ""), Number(row.revenue));
  }

  const byClinic = clinicRows.map((row) => {
    const clinic = String(row.clinic ?? "Unknown");
    return {
      clinic,
      revenue: Number(row.revenue),
      revenueLY: lyMap.get(clinic) ?? 0,
    };
  });

  const totalOpportunities = oppNew + oppExisting;
  const totalConverted = convertedNew + convertedExisting;

  return {
    revenue: {
      ha,
      nonHa,
      total: ha + nonHa,
      haLY,
      nonHaLY,
      totalLY: haLY + nonHaLY,
    },
    patients: {
      new: Number(pat.new_patients),
      existing: Number(pat.existing_patients),
      total: Number(pat.total_patients),
    },
    appointments: {
      opportunities: totalOpportunities,
      booked: bookedNew + bookedExisting,
      completed: completedNew + completedExisting,
      converted: totalConverted,
    },
    byClinic,
    funnel: [
      { stage: "Opportunities", new: oppNew, existing: oppExisting },
      { stage: "Booked", new: bookedNew, existing: bookedExisting },
      { stage: "Completed", new: completedNew, existing: completedExisting },
      { stage: "Converted (HA)", new: convertedNew, existing: convertedExisting },
    ],
  };
}

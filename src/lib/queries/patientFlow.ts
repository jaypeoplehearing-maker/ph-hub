import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
} from "date-fns";

type Filters = { location?: string; provider?: string };

export type CalendarDay = {
  date: string;
  opportunities: number;
  booked: number;
};

export type PatientFlowKpis = {
  newPatients: number;
  existingPatients: number;
  totalOpps: number;
  booked: number;
  bookingRate: number;
  completionRate: number;
};

type RawCalRow = {
  start_time: unknown;
  opportunities: unknown;
  booked: unknown;
};

type RawKpiRow = {
  new_patients: unknown;
  existing_patients: unknown;
  total_opps: unknown;
  booked: unknown;
  completed: unknown;
};

export async function getScheduleCalendarData(
  year: number,
  month: number,
  filters: Filters
): Promise<CalendarDay[]> {
  const monthStart = startOfMonth(new Date(year, month - 1, 1));
  const monthEnd = endOfMonth(monthStart);

  const rows = await prisma.$queryRaw<RawCalRow[]>(
    Prisma.sql`
      SELECT
        DATE(e.start_time) as start_time,
        COUNT(*) as opportunities,
        COUNT(CASE WHEN e.status ILIKE 'Completed' THEN 1 END) as booked
      FROM events e
      WHERE e.start_time >= ${monthStart}
        AND e.start_time <= ${monthEnd}
        ${filters.location ? Prisma.sql`AND e.location_name = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND e.practitioner = ${filters.provider}` : Prisma.empty}
      GROUP BY DATE(e.start_time)
      ORDER BY start_time
    `
  );

  const dataMap = new Map<string, { opportunities: number; booked: number }>();
  for (const row of rows) {
    const d = new Date(row.start_time as string);
    const key = format(d, "yyyy-MM-dd");
    dataMap.set(key, {
      opportunities: Number(row.opportunities),
      booked: Number(row.booked),
    });
  }

  const allDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
  return allDays.map((day) => {
    const key = format(day, "yyyy-MM-dd");
    const entry = dataMap.get(key) ?? { opportunities: 0, booked: 0 };
    return {
      date: key,
      opportunities: entry.opportunities,
      booked: entry.booked,
    };
  });
}

export async function getPatientFlowKpis(
  filters: Filters
): Promise<PatientFlowKpis> {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const rows = await prisma.$queryRaw<RawKpiRow[]>(
    Prisma.sql`
      WITH first_visits AS (
        SELECT client_id, MIN(start_time) as first_visit_date
        FROM events
        GROUP BY client_id
      )
      SELECT
        COUNT(DISTINCT CASE WHEN fv.first_visit_date >= ${monthStart} THEN e.client_id END) as new_patients,
        COUNT(DISTINCT CASE WHEN fv.first_visit_date < ${monthStart} THEN e.client_id END) as existing_patients,
        COUNT(*) as total_opps,
        COUNT(CASE WHEN e.status ILIKE 'Booked' OR e.status ILIKE 'Completed' THEN 1 END) as booked,
        COUNT(CASE WHEN e.status ILIKE 'Completed' THEN 1 END) as completed
      FROM events e
      JOIN first_visits fv ON e.client_id = fv.client_id
      WHERE e.start_time >= ${monthStart}
        AND e.start_time <= ${monthEnd}
        ${filters.location ? Prisma.sql`AND e.location_name = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND e.practitioner = ${filters.provider}` : Prisma.empty}
    `
  );

  const row = rows[0] ?? {
    new_patients: 0,
    existing_patients: 0,
    total_opps: 0,
    booked: 0,
    completed: 0,
  };

  const totalOpps = Number(row.total_opps);
  const booked = Number(row.booked);
  const completed = Number(row.completed);

  return {
    newPatients: Number(row.new_patients),
    existingPatients: Number(row.existing_patients),
    totalOpps,
    booked,
    bookingRate: totalOpps > 0 ? (booked / totalOpps) * 100 : 0,
    completionRate: booked > 0 ? (completed / booked) * 100 : 0,
  };
}

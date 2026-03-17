import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { startOfWeek, endOfWeek, format } from "date-fns";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ReferralChannel =
  | "Physician Referral"
  | "Patient Referral"
  | "Staff Referral"
  | "Digital Marketing"
  | "Outreach & Event"
  | "Signage & Walk-in"
  | "EarWorks";

export const REFERRAL_CHANNELS: ReferralChannel[] = [
  "Physician Referral",
  "Patient Referral",
  "Staff Referral",
  "Digital Marketing",
  "Outreach & Event",
  "Signage & Walk-in",
  "EarWorks",
];

export type WeeklyChannelRow = {
  channel: string;
  newLeads: number;
  goalLeads: number;
  newPatientsCreated: number;
  newPatientsScheduled: number;
  actualBookingPct: number;
  notes: string;
};

export type WeeklyReferralData = {
  weekStart: string;
  weekEnd: string;
  rows: WeeklyChannelRow[];
};

export type ReferralSourceRow = {
  referrerType: string;
  count: number;
  revenue: number;
};

export type ReferralSourceData = {
  rows: ReferralSourceRow[];
  totalReferrals: number;
  totalRevenue: number;
  totalBooked: number;
};

export type MdReferralRow = {
  physicianName: string;
  referralCount: number;
  bookedCount: number;
  unitsSold: number;
  haRevenue: number;
};

export type MdReferralData = {
  totalReferrals: number;
  bookedPct: number;
  unitsSold: number;
  haRevenue: number;
  rows: MdReferralRow[];
};

export type EntReferralRow = {
  physicianName: string;
  referrals: number;
  booked: number;
  units: number;
  haRevenue: number;
};

export type EntData = {
  entReferrals: number;
  entAppointments: number;
  bookedPct: number;
  conversionPct: number;
  haRevenue: number;
  rows: EntReferralRow[];
};

// ─── Raw row types ─────────────────────────────────────────────────────────────

type RawWeeklyEntry = {
  channel: unknown;
  new_leads: unknown;
  goal_leads: unknown;
  notes: unknown;
};

type RawCreatedRow = {
  channel: unknown;
  cnt: unknown;
};

type RawScheduledRow = {
  channel: unknown;
  cnt: unknown;
};

type RawReferralSourceRow = {
  referrer_type: unknown;
  cnt: unknown;
  revenue: unknown;
  booked: unknown;
};

type RawMdRow = {
  physician_name: unknown;
  referral_count: unknown;
  booked_count: unknown;
  units_sold: unknown;
  ha_revenue: unknown;
};

type RawEntRow = {
  physician_name: unknown;
  referrals: unknown;
  booked: unknown;
  units: unknown;
  ha_revenue: unknown;
};

type RawEntKpi = {
  ent_referrals: unknown;
  ent_appointments: unknown;
  ha_revenue: unknown;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toNum(v: unknown): number {
  if (v === null || v === undefined) return 0;
  const n = Number(v);
  return isNaN(n) ? 0 : n;
}

function toStr(v: unknown): string {
  return v != null ? String(v) : "";
}

// ─── Query functions ──────────────────────────────────────────────────────────

export async function getWeeklyReferralData(
  weekStart: Date
): Promise<WeeklyReferralData> {
  const wStart = startOfWeek(weekStart, { weekStartsOn: 1 });
  const wEnd = endOfWeek(weekStart, { weekStartsOn: 1 });

  // Manual entries from weekly_referral_entries
  const entries = await prisma.$queryRaw<RawWeeklyEntry[]>(
    Prisma.sql`
      SELECT channel, new_leads, goal_leads, notes
      FROM weekly_referral_entries
      WHERE week_start = ${format(wStart, "yyyy-MM-dd")}
    `
  );

  // New patients created this week from client_demographics by referrer_type
  const created = await prisma.$queryRaw<RawCreatedRow[]>(
    Prisma.sql`
      SELECT referrer_type AS channel, COUNT(*) AS cnt
      FROM client_demographics
      WHERE created_time >= ${wStart}
        AND created_time < ${wEnd}
        AND referrer_type IS NOT NULL
      GROUP BY referrer_type
    `
  );

  // New patients scheduled this week from events (sales_opportunity = true)
  const scheduled = await prisma.$queryRaw<RawScheduledRow[]>(
    Prisma.sql`
      SELECT cd.referrer_type AS channel, COUNT(DISTINCT e.client_id) AS cnt
      FROM events e
      JOIN client_demographics cd ON cd.client_id = e.client_id
      WHERE e.start_time >= ${wStart}
        AND e.start_time < ${wEnd}
        AND e.sales_opportunity = true
        AND cd.referrer_type IS NOT NULL
      GROUP BY cd.referrer_type
    `
  );

  // Build lookup maps
  const entryMap = new Map<string, { newLeads: number; goalLeads: number; notes: string }>();
  for (const e of entries) {
    entryMap.set(toStr(e.channel), {
      newLeads: toNum(e.new_leads),
      goalLeads: toNum(e.goal_leads),
      notes: toStr(e.notes),
    });
  }

  const createdMap = new Map<string, number>();
  for (const c of created) {
    const key = toStr(c.channel).toLowerCase();
    createdMap.set(key, toNum(c.cnt));
  }

  const scheduledMap = new Map<string, number>();
  for (const s of scheduled) {
    const key = toStr(s.channel).toLowerCase();
    scheduledMap.set(key, toNum(s.cnt));
  }

  // Helper: look up created/scheduled by matching channel name prefix
  function lookupByChannel(map: Map<string, number>, channel: string): number {
    const lower = channel.toLowerCase();
    for (const [key, val] of map.entries()) {
      if (key.includes(lower.split(" ")[0]) || lower.includes(key.split(" ")[0])) {
        return val;
      }
    }
    return 0;
  }

  const rows: WeeklyChannelRow[] = REFERRAL_CHANNELS.map((channel) => {
    const entry = entryMap.get(channel) ?? { newLeads: 0, goalLeads: 0, notes: "" };
    const newPatientsCreated = lookupByChannel(createdMap, channel);
    const newPatientsScheduled = lookupByChannel(scheduledMap, channel);
    const actualBookingPct =
      entry.newLeads > 0
        ? Math.round((newPatientsScheduled / entry.newLeads) * 100)
        : 0;

    return {
      channel,
      newLeads: entry.newLeads,
      goalLeads: entry.goalLeads,
      newPatientsCreated,
      newPatientsScheduled,
      actualBookingPct,
      notes: entry.notes,
    };
  });

  return {
    weekStart: format(wStart, "yyyy-MM-dd"),
    weekEnd: format(wEnd, "yyyy-MM-dd"),
    rows,
  };
}

export async function getReferralSourceData(
  start: Date,
  end: Date
): Promise<ReferralSourceData> {
  const rows = await prisma.$queryRaw<RawReferralSourceRow[]>(
    Prisma.sql`
      SELECT
        COALESCE(im.referrer_type, cd.referrer_type, 'Unknown') AS referrer_type,
        COUNT(DISTINCT im.client_id) AS cnt,
        COALESCE(SUM(ili.price - COALESCE(ili.discount, 0)), 0) AS revenue,
        COUNT(DISTINCT CASE WHEN e.status ILIKE 'Completed' THEN e.client_id END) AS booked
      FROM invoice_master im
      LEFT JOIN client_demographics cd ON cd.client_id = im.client_id
      LEFT JOIN invoice_line_items ili ON ili.order_id = im.order_id
      LEFT JOIN events e ON e.client_id = im.client_id
        AND e.start_time >= ${start}
        AND e.start_time < ${end}
      WHERE im.invoice_date >= ${start}
        AND im.invoice_date < ${end}
        AND (im.returned IS NULL OR im.returned = false)
      GROUP BY COALESCE(im.referrer_type, cd.referrer_type, 'Unknown')
      ORDER BY revenue DESC
    `
  );

  const mapped: ReferralSourceRow[] = rows.map((r) => ({
    referrerType: toStr(r.referrer_type) || "Unknown",
    count: toNum(r.cnt),
    revenue: toNum(r.revenue),
  }));

  const totalReferrals = mapped.reduce((s, r) => s + r.count, 0);
  const totalRevenue = mapped.reduce((s, r) => s + r.revenue, 0);
  const totalBooked = rows.reduce((s, r) => s + toNum(r.booked), 0);

  return { rows: mapped, totalReferrals, totalRevenue, totalBooked };
}

export async function getMdReferralData(
  start: Date,
  end: Date
): Promise<MdReferralData> {
  const rows = await prisma.$queryRaw<RawMdRow[]>(
    Prisma.sql`
      SELECT
        CONCAT(p.given_name, ' ', p.surname) AS physician_name,
        COUNT(DISTINCT cd.client_id) AS referral_count,
        COUNT(DISTINCT CASE WHEN e.status ILIKE 'Completed' THEN cd.client_id END) AS booked_count,
        COALESCE(SUM(ili.price - COALESCE(ili.discount, 0)), 0) AS ha_revenue,
        COUNT(ili.order_id) AS units_sold
      FROM client_demographics cd
      JOIN client_physicians cp ON cp.client_id = cd.client_id
      JOIN physicians p ON p.physician_id = cp.physician_id
      LEFT JOIN events e ON e.client_id = cd.client_id
        AND e.start_time >= ${start}
        AND e.start_time < ${end}
      LEFT JOIN invoice_master im ON im.client_id = cd.client_id
        AND im.invoice_date >= ${start}
        AND im.invoice_date < ${end}
        AND (im.returned IS NULL OR im.returned = false)
      LEFT JOIN invoice_line_items ili ON ili.order_id = im.order_id
        AND ili.item_type ILIKE '%hearing aid%'
      WHERE (
        cd.referrer_type ILIKE '%physician%'
        OR cd.referrer_type ILIKE '%md%'
        OR cd.referrer_type ILIKE '%doctor%'
      )
      GROUP BY p.physician_id, p.given_name, p.surname
      ORDER BY referral_count DESC
    `
  );

  const mapped: MdReferralRow[] = rows.map((r) => ({
    physicianName: toStr(r.physician_name),
    referralCount: toNum(r.referral_count),
    bookedCount: toNum(r.booked_count),
    unitsSold: toNum(r.units_sold),
    haRevenue: toNum(r.ha_revenue),
  }));

  const totalReferrals = mapped.reduce((s, r) => s + r.referralCount, 0);
  const totalBooked = mapped.reduce((s, r) => s + r.bookedCount, 0);
  const bookedPct = totalReferrals > 0 ? Math.round((totalBooked / totalReferrals) * 100) : 0;
  const unitsSold = mapped.reduce((s, r) => s + r.unitsSold, 0);
  const haRevenue = mapped.reduce((s, r) => s + r.haRevenue, 0);

  return { totalReferrals, bookedPct, unitsSold, haRevenue, rows: mapped };
}

export async function getEntData(start: Date, end: Date): Promise<EntData> {
  const kpiRows = await prisma.$queryRaw<RawEntKpi[]>(
    Prisma.sql`
      SELECT
        COUNT(DISTINCT cd.client_id) AS ent_referrals,
        COUNT(DISTINCT e.client_id) AS ent_appointments,
        COALESCE(SUM(ili.price - COALESCE(ili.discount, 0)), 0) AS ha_revenue
      FROM client_demographics cd
      LEFT JOIN events e ON e.client_id = cd.client_id
        AND (e.event_type ILIKE '%ENT%' OR e.referrer_type ILIKE '%ENT%')
        AND e.start_time >= ${start}
        AND e.start_time < ${end}
      LEFT JOIN invoice_master im ON im.client_id = cd.client_id
        AND im.invoice_date >= ${start}
        AND im.invoice_date < ${end}
        AND (im.returned IS NULL OR im.returned = false)
      LEFT JOIN invoice_line_items ili ON ili.order_id = im.order_id
        AND ili.item_type ILIKE '%hearing aid%'
      WHERE (
        cd.referrer_type ILIKE '%ENT%'
        OR EXISTS (
          SELECT 1 FROM events ev
          WHERE ev.client_id = cd.client_id
            AND (ev.event_type ILIKE '%ENT%' OR ev.referrer_type ILIKE '%ENT%')
            AND ev.start_time >= ${start}
            AND ev.start_time < ${end}
        )
      )
    `
  );

  const kpi = kpiRows[0];
  const entReferrals = toNum(kpi?.ent_referrals);
  const entAppointments = toNum(kpi?.ent_appointments);
  const haRevenue = toNum(kpi?.ha_revenue);

  const physicianRows = await prisma.$queryRaw<RawEntRow[]>(
    Prisma.sql`
      SELECT
        CONCAT(p.given_name, ' ', p.surname) AS physician_name,
        COUNT(DISTINCT cd.client_id) AS referrals,
        COUNT(DISTINCT CASE WHEN e.status ILIKE 'Completed' THEN cd.client_id END) AS booked,
        COUNT(ili.order_id) AS units,
        COALESCE(SUM(ili.price - COALESCE(ili.discount, 0)), 0) AS ha_revenue
      FROM client_demographics cd
      JOIN client_physicians cp ON cp.client_id = cd.client_id
      JOIN physicians p ON p.physician_id = cp.physician_id
      LEFT JOIN events e ON e.client_id = cd.client_id
        AND (e.event_type ILIKE '%ENT%' OR e.referrer_type ILIKE '%ENT%')
        AND e.start_time >= ${start}
        AND e.start_time < ${end}
      LEFT JOIN invoice_master im ON im.client_id = cd.client_id
        AND im.invoice_date >= ${start}
        AND im.invoice_date < ${end}
        AND (im.returned IS NULL OR im.returned = false)
      LEFT JOIN invoice_line_items ili ON ili.order_id = im.order_id
        AND ili.item_type ILIKE '%hearing aid%'
      WHERE (
        cd.referrer_type ILIKE '%ENT%'
        OR EXISTS (
          SELECT 1 FROM events ev
          WHERE ev.client_id = cd.client_id
            AND (ev.event_type ILIKE '%ENT%' OR ev.referrer_type ILIKE '%ENT%')
            AND ev.start_time >= ${start}
            AND ev.start_time < ${end}
        )
      )
      GROUP BY p.physician_id, p.given_name, p.surname
      ORDER BY referrals DESC
    `
  );

  const rows: EntReferralRow[] = physicianRows.map((r) => ({
    physicianName: toStr(r.physician_name),
    referrals: toNum(r.referrals),
    booked: toNum(r.booked),
    units: toNum(r.units),
    haRevenue: toNum(r.ha_revenue),
  }));

  const totalBooked = rows.reduce((s, r) => s + r.booked, 0);
  const bookedPct = entAppointments > 0 ? Math.round((totalBooked / entAppointments) * 100) : 0;
  const conversionPct = entReferrals > 0 ? Math.round((totalBooked / entReferrals) * 100) : 0;

  return { entReferrals, entAppointments, bookedPct, conversionPct, haRevenue, rows };
}

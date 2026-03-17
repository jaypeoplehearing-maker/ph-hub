import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export type ReferralRow = {
  clientId: string;
  branchId: string;
  referralDate: string;
  referrerName: string;
  refereeName: string;
  provider: string;
  location: string;
  called: boolean;
  calledAt: string | null;
  giftCardGiven: boolean;
  giftCardAt: string | null;
  hasConversion: boolean;
};

export type ReferralKpis = {
  totalReferrals: number;
  calledPct: number;
  giftCardsGiven: number;
  giftCardsPending: number;
  conversionPct: number;
};

export type ReferralTrackerData = {
  kpis: ReferralKpis;
  referrals: ReferralRow[];
};

type Filters = {
  location?: string;
  provider?: string;
  monthStart?: Date;
  monthEnd?: Date;
};

type RawReferralRow = {
  client_id: unknown;
  branch_id: unknown;
  created_time: unknown;
  referral_source: unknown;
  given_name: unknown;
  surname: unknown;
  practitioner: unknown;
  trip_name: unknown;
  called: unknown;
  called_at: unknown;
  gift_card_given: unknown;
  gift_card_at: unknown;
  has_conversion: unknown;
};

export async function getReferralTrackerData(
  filters: Filters
): Promise<ReferralTrackerData> {
  const rows = await prisma.$queryRaw<RawReferralRow[]>(
    Prisma.sql`
      SELECT
        cd.client_id,
        cd.branch_id,
        cd.created_time,
        cd.referral_source,
        cd.given_name,
        cd.surname,
        cd.practitioner,
        cd.trip_name,
        COALESCE(ra.called, false) AS called,
        ra.called_at,
        COALESCE(ra.gift_card_given, false) AS gift_card_given,
        ra.gift_card_at,
        CASE
          WHEN EXISTS (
            SELECT 1 FROM events e
            WHERE e.client_id = cd.client_id
              AND e.status ILIKE 'Completed'
          ) OR EXISTS (
            SELECT 1 FROM invoice_master im
            WHERE im.client_id = cd.client_id
          ) THEN true
          ELSE false
        END AS has_conversion
      FROM client_demographics cd
      LEFT JOIN referral_actions ra
        ON ra.client_id = cd.client_id AND ra.branch_id = cd.branch_id
      WHERE cd.referrer_type IN ('Client', 'Patient')
        ${filters.location ? Prisma.sql`AND cd.trip_name = ${filters.location}` : Prisma.empty}
        ${filters.provider ? Prisma.sql`AND cd.practitioner = ${filters.provider}` : Prisma.empty}
        ${filters.monthStart ? Prisma.sql`AND cd.created_time >= ${filters.monthStart}` : Prisma.empty}
        ${filters.monthEnd ? Prisma.sql`AND cd.created_time <= ${filters.monthEnd}` : Prisma.empty}
      ORDER BY cd.created_time DESC
    `
  );

  const referrals: ReferralRow[] = rows.map((r) => ({
    clientId: String(r.client_id ?? ""),
    branchId: String(r.branch_id ?? ""),
    referralDate: r.created_time
      ? new Date(r.created_time as string).toISOString()
      : "",
    referrerName: String(r.referral_source ?? ""),
    refereeName: [r.given_name, r.surname].filter(Boolean).join(" "),
    provider: String(r.practitioner ?? ""),
    location: String(r.trip_name ?? ""),
    called: Boolean(r.called),
    calledAt: r.called_at ? new Date(r.called_at as string).toISOString() : null,
    giftCardGiven: Boolean(r.gift_card_given),
    giftCardAt: r.gift_card_at
      ? new Date(r.gift_card_at as string).toISOString()
      : null,
    hasConversion: Boolean(r.has_conversion),
  }));

  const total = referrals.length;
  const calledCount = referrals.filter((r) => r.called).length;
  const giftCardsGiven = referrals.filter((r) => r.giftCardGiven).length;
  const giftCardsPending = total - giftCardsGiven;
  const conversions = referrals.filter((r) => r.hasConversion).length;

  const kpis: ReferralKpis = {
    totalReferrals: total,
    calledPct: total > 0 ? (calledCount / total) * 100 : 0,
    giftCardsGiven,
    giftCardsPending,
    conversionPct: total > 0 ? (conversions / total) * 100 : 0,
  };

  return { kpis, referrals };
}

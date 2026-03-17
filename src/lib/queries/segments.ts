import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export type SegmentPatient = {
  clientId: string;
  patientName: string;
  lastVisit: string | null;
  location: string;
  provider: string;
  phone: string;
};

export type SegmentId =
  | "olderHearingAids"
  | "testedNotTreated"
  | "createdNotBooked"
  | "noContact12Months"
  | "singleDevice"
  | "cancelledNotRebooked"
  | "recallDue"
  | "referredNeverShowed";

export type Segment = {
  id: SegmentId;
  label: string;
  description: string;
  count: number;
};

export type SegmentsData = {
  segments: Segment[];
};

type Filters = { location?: string; provider?: string };

type RawCountRow = { count: unknown };

type RawPatientRow = {
  client_id: unknown;
  given_name: unknown;
  surname: unknown;
  last_visit: unknown;
  trip_name: unknown;
  location_name: unknown;
  practitioner: unknown;
  home_telephone_no: unknown;
  mobile_telephone_no: unknown;
};

function toPatient(r: RawPatientRow): SegmentPatient {
  return {
    clientId: String(r.client_id ?? ""),
    patientName: [r.given_name, r.surname].filter(Boolean).join(" "),
    lastVisit: r.last_visit ? new Date(r.last_visit as string).toISOString() : null,
    location: String(r.trip_name ?? r.location_name ?? ""),
    provider: String(r.practitioner ?? ""),
    phone: String(r.mobile_telephone_no ?? r.home_telephone_no ?? ""),
  };
}

export async function getSegmentCounts(filters: Filters): Promise<Segment[]> {
  const locationFilter = (alias: string) =>
    filters.location
      ? Prisma.sql`AND ${Prisma.raw(alias)}.trip_name = ${filters.location}`
      : Prisma.empty;

  const providerFilter = (alias: string) =>
    filters.provider
      ? Prisma.sql`AND ${Prisma.raw(alias)}.practitioner = ${filters.provider}`
      : Prisma.empty;

  const locationEventsFilter = (alias: string) =>
    filters.location
      ? Prisma.sql`AND ${Prisma.raw(alias)}.location_name = ${filters.location}`
      : Prisma.empty;

  const providerEventsFilter = (alias: string) =>
    filters.provider
      ? Prisma.sql`AND ${Prisma.raw(alias)}.practitioner = ${filters.provider}`
      : Prisma.empty;

  const [
    olderHA,
    tnt,
    createdNotBooked,
    noContact,
    singleDevice,
    cancelled,
    recallDue,
    referredNeverShowed,
  ] = await Promise.all([
    // Older Hearing Aids: purchase_date < NOW() - 4 years AND status = 'Active'
    prisma.$queryRaw<RawCountRow[]>(
      Prisma.sql`
        SELECT COUNT(DISTINCT ca.client_id) as count
        FROM client_aids ca
        JOIN client_demographics cd ON cd.client_id = ca.client_id
        WHERE ca.purchase_date < NOW() - INTERVAL '4 years'
          AND ca.status ILIKE 'Active'
          ${locationFilter("cd")}
          ${providerFilter("cd")}
      `
    ),

    // Tested, Not Treated: hearing test completed, no HA invoice
    prisma.$queryRaw<RawCountRow[]>(
      Prisma.sql`
        SELECT COUNT(DISTINCT e.client_id) as count
        FROM events e
        WHERE e.event_type ILIKE 'Hearing Test%'
          AND e.status ILIKE 'Completed'
          AND NOT EXISTS (
            SELECT 1 FROM invoice_line_items ili
            WHERE ili.client_id = e.client_id
              AND ili.item_type = 'ha'
          )
          ${locationEventsFilter("e")}
          ${providerEventsFilter("e")}
      `
    ),

    // Created, Not Booked: new patient in last 90 days with no events
    prisma.$queryRaw<RawCountRow[]>(
      Prisma.sql`
        SELECT COUNT(*) as count
        FROM client_demographics cd
        WHERE cd.created_time >= NOW() - INTERVAL '90 days'
          AND NOT EXISTS (
            SELECT 1 FROM events e WHERE e.client_id = cd.client_id
          )
          ${locationFilter("cd")}
          ${providerFilter("cd")}
      `
    ),

    // No Contact 12+ Months: last event more than 12 months ago
    prisma.$queryRaw<RawCountRow[]>(
      Prisma.sql`
        SELECT COUNT(DISTINCT cd.client_id) as count
        FROM client_demographics cd
        JOIN (
          SELECT client_id, MAX(start_time) as last_event
          FROM events
          GROUP BY client_id
        ) le ON le.client_id = cd.client_id
        WHERE le.last_event < NOW() - INTERVAL '12 months'
          ${locationFilter("cd")}
          ${providerFilter("cd")}
      `
    ),

    // Single Device: exactly one active HA
    prisma.$queryRaw<RawCountRow[]>(
      Prisma.sql`
        SELECT COUNT(*) as count
        FROM (
          SELECT ca.client_id
          FROM client_aids ca
          JOIN client_demographics cd ON cd.client_id = ca.client_id
          WHERE ca.status ILIKE 'Active'
            ${locationFilter("cd")}
            ${providerFilter("cd")}
          GROUP BY ca.client_id
          HAVING COUNT(*) = 1
        ) sub
      `
    ),

    // Cancelled, Not Rebooked: cancelled event, no future event
    prisma.$queryRaw<RawCountRow[]>(
      Prisma.sql`
        SELECT COUNT(DISTINCT e.client_id) as count
        FROM events e
        WHERE e.status ILIKE 'Cancelled'
          AND NOT EXISTS (
            SELECT 1 FROM events e2
            WHERE e2.client_id = e.client_id
              AND e2.start_time > NOW()
          )
          ${locationEventsFilter("e")}
          ${providerEventsFilter("e")}
      `
    ),

    // Recall Due: recall_date <= NOW(), no booked event after recall_date
    prisma.$queryRaw<RawCountRow[]>(
      Prisma.sql`
        SELECT COUNT(DISTINCT cr.client_id) as count
        FROM client_recalls cr
        JOIN client_demographics cd ON cd.client_id = cr.client_id
        WHERE cr.recall_date <= NOW()
          AND NOT EXISTS (
            SELECT 1 FROM events e
            WHERE e.client_id = cr.client_id
              AND e.start_time > cr.recall_date
              AND e.status NOT ILIKE 'Cancelled'
          )
          ${locationFilter("cd")}
          ${providerFilter("cd")}
      `
    ),

    // Referred, Never Showed: referrer_type = 'Client', no completed event
    prisma.$queryRaw<RawCountRow[]>(
      Prisma.sql`
        SELECT COUNT(*) as count
        FROM client_demographics cd
        WHERE cd.referrer_type IN ('Client', 'Patient')
          AND NOT EXISTS (
            SELECT 1 FROM events e
            WHERE e.client_id = cd.client_id
              AND e.status ILIKE 'Completed'
          )
          ${locationFilter("cd")}
          ${providerFilter("cd")}
      `
    ),
  ]);

  return [
    {
      id: "olderHearingAids",
      label: "Older Hearing Aids",
      description: "Patients with active hearing aids purchased 4+ years ago — prime upgrade candidates.",
      count: Number(olderHA[0]?.count ?? 0),
    },
    {
      id: "testedNotTreated",
      label: "Tested, Not Treated (TNT)",
      description: "Patients who completed a hearing test but have no hearing aid purchase on file.",
      count: Number(tnt[0]?.count ?? 0),
    },
    {
      id: "createdNotBooked",
      label: "Created, Not Booked",
      description: "New patients added in the last 90 days who have never had an appointment booked.",
      count: Number(createdNotBooked[0]?.count ?? 0),
    },
    {
      id: "noContact12Months",
      label: "No Contact 12+ Months",
      description: "Patients whose last recorded appointment was over 12 months ago.",
      count: Number(noContact[0]?.count ?? 0),
    },
    {
      id: "singleDevice",
      label: "Single Device",
      description: "Patients with only one active hearing aid — potential bilateral fitting candidates.",
      count: Number(singleDevice[0]?.count ?? 0),
    },
    {
      id: "cancelledNotRebooked",
      label: "Cancelled, Not Rebooked",
      description: "Patients with a cancelled appointment who have no future booking.",
      count: Number(cancelled[0]?.count ?? 0),
    },
    {
      id: "recallDue",
      label: "Recall Due",
      description: "Patients whose recall date has passed and have no follow-up appointment booked.",
      count: Number(recallDue[0]?.count ?? 0),
    },
    {
      id: "referredNeverShowed",
      label: "Referred, Never Showed",
      description: "Patients referred by existing clients who have never had a completed appointment.",
      count: Number(referredNeverShowed[0]?.count ?? 0),
    },
  ];
}

export async function getSegmentPatients(
  segmentId: SegmentId,
  filters: Filters
): Promise<SegmentPatient[]> {
  const locationFilter = (alias: string) =>
    filters.location
      ? Prisma.sql`AND ${Prisma.raw(alias)}.trip_name = ${filters.location}`
      : Prisma.empty;

  const providerFilter = (alias: string) =>
    filters.provider
      ? Prisma.sql`AND ${Prisma.raw(alias)}.practitioner = ${filters.provider}`
      : Prisma.empty;

  const locationEventsFilter = (alias: string) =>
    filters.location
      ? Prisma.sql`AND ${Prisma.raw(alias)}.location_name = ${filters.location}`
      : Prisma.empty;

  const providerEventsFilter = (alias: string) =>
    filters.provider
      ? Prisma.sql`AND ${Prisma.raw(alias)}.practitioner = ${filters.provider}`
      : Prisma.empty;

  let rows: RawPatientRow[] = [];

  if (segmentId === "olderHearingAids") {
    rows = await prisma.$queryRaw<RawPatientRow[]>(
      Prisma.sql`
        SELECT DISTINCT cd.client_id, cd.given_name, cd.surname,
          (SELECT MAX(e.start_time) FROM events e WHERE e.client_id = cd.client_id) as last_visit,
          cd.trip_name, NULL::text as location_name, cd.practitioner,
          cd.home_telephone_no, cd.mobile_telephone_no
        FROM client_aids ca
        JOIN client_demographics cd ON cd.client_id = ca.client_id
        WHERE ca.purchase_date < NOW() - INTERVAL '4 years'
          AND ca.status ILIKE 'Active'
          ${locationFilter("cd")}
          ${providerFilter("cd")}
        LIMIT 500
      `
    );
  } else if (segmentId === "testedNotTreated") {
    rows = await prisma.$queryRaw<RawPatientRow[]>(
      Prisma.sql`
        SELECT DISTINCT cd.client_id, cd.given_name, cd.surname,
          MAX(e.start_time) as last_visit,
          cd.trip_name, e.location_name, e.practitioner,
          cd.home_telephone_no, cd.mobile_telephone_no
        FROM events e
        JOIN client_demographics cd ON cd.client_id = e.client_id
        WHERE e.event_type ILIKE 'Hearing Test%'
          AND e.status ILIKE 'Completed'
          AND NOT EXISTS (
            SELECT 1 FROM invoice_line_items ili
            WHERE ili.client_id = e.client_id AND ili.item_type = 'ha'
          )
          ${locationEventsFilter("e")}
          ${providerEventsFilter("e")}
        GROUP BY cd.client_id, cd.given_name, cd.surname, cd.trip_name, e.location_name, e.practitioner, cd.home_telephone_no, cd.mobile_telephone_no
        LIMIT 500
      `
    );
  } else if (segmentId === "createdNotBooked") {
    rows = await prisma.$queryRaw<RawPatientRow[]>(
      Prisma.sql`
        SELECT cd.client_id, cd.given_name, cd.surname,
          NULL::timestamptz as last_visit,
          cd.trip_name, NULL::text as location_name, cd.practitioner,
          cd.home_telephone_no, cd.mobile_telephone_no
        FROM client_demographics cd
        WHERE cd.created_time >= NOW() - INTERVAL '90 days'
          AND NOT EXISTS (
            SELECT 1 FROM events e WHERE e.client_id = cd.client_id
          )
          ${locationFilter("cd")}
          ${providerFilter("cd")}
        LIMIT 500
      `
    );
  } else if (segmentId === "noContact12Months") {
    rows = await prisma.$queryRaw<RawPatientRow[]>(
      Prisma.sql`
        SELECT cd.client_id, cd.given_name, cd.surname,
          le.last_event as last_visit,
          cd.trip_name, NULL::text as location_name, cd.practitioner,
          cd.home_telephone_no, cd.mobile_telephone_no
        FROM client_demographics cd
        JOIN (
          SELECT client_id, MAX(start_time) as last_event
          FROM events
          GROUP BY client_id
        ) le ON le.client_id = cd.client_id
        WHERE le.last_event < NOW() - INTERVAL '12 months'
          ${locationFilter("cd")}
          ${providerFilter("cd")}
        ORDER BY le.last_event ASC
        LIMIT 500
      `
    );
  } else if (segmentId === "singleDevice") {
    rows = await prisma.$queryRaw<RawPatientRow[]>(
      Prisma.sql`
        SELECT cd.client_id, cd.given_name, cd.surname,
          (SELECT MAX(e.start_time) FROM events e WHERE e.client_id = cd.client_id) as last_visit,
          cd.trip_name, NULL::text as location_name, cd.practitioner,
          cd.home_telephone_no, cd.mobile_telephone_no
        FROM client_demographics cd
        WHERE cd.client_id IN (
          SELECT ca.client_id
          FROM client_aids ca
          WHERE ca.status ILIKE 'Active'
          GROUP BY ca.client_id
          HAVING COUNT(*) = 1
        )
          ${locationFilter("cd")}
          ${providerFilter("cd")}
        LIMIT 500
      `
    );
  } else if (segmentId === "cancelledNotRebooked") {
    rows = await prisma.$queryRaw<RawPatientRow[]>(
      Prisma.sql`
        SELECT DISTINCT cd.client_id, cd.given_name, cd.surname,
          (SELECT MAX(e2.start_time) FROM events e2 WHERE e2.client_id = e.client_id AND e2.status ILIKE 'Completed') as last_visit,
          cd.trip_name, e.location_name, e.practitioner,
          cd.home_telephone_no, cd.mobile_telephone_no
        FROM events e
        JOIN client_demographics cd ON cd.client_id = e.client_id
        WHERE e.status ILIKE 'Cancelled'
          AND NOT EXISTS (
            SELECT 1 FROM events e3
            WHERE e3.client_id = e.client_id AND e3.start_time > NOW()
          )
          ${locationEventsFilter("e")}
          ${providerEventsFilter("e")}
        LIMIT 500
      `
    );
  } else if (segmentId === "recallDue") {
    rows = await prisma.$queryRaw<RawPatientRow[]>(
      Prisma.sql`
        SELECT DISTINCT cd.client_id, cd.given_name, cd.surname,
          (SELECT MAX(e.start_time) FROM events e WHERE e.client_id = cd.client_id) as last_visit,
          cd.trip_name, NULL::text as location_name, cd.practitioner,
          cd.home_telephone_no, cd.mobile_telephone_no
        FROM client_recalls cr
        JOIN client_demographics cd ON cd.client_id = cr.client_id
        WHERE cr.recall_date <= NOW()
          AND NOT EXISTS (
            SELECT 1 FROM events e
            WHERE e.client_id = cr.client_id
              AND e.start_time > cr.recall_date
              AND e.status NOT ILIKE 'Cancelled'
          )
          ${locationFilter("cd")}
          ${providerFilter("cd")}
        LIMIT 500
      `
    );
  } else if (segmentId === "referredNeverShowed") {
    rows = await prisma.$queryRaw<RawPatientRow[]>(
      Prisma.sql`
        SELECT cd.client_id, cd.given_name, cd.surname,
          NULL::timestamptz as last_visit,
          cd.trip_name, NULL::text as location_name, cd.practitioner,
          cd.home_telephone_no, cd.mobile_telephone_no
        FROM client_demographics cd
        WHERE cd.referrer_type IN ('Client', 'Patient')
          AND NOT EXISTS (
            SELECT 1 FROM events e
            WHERE e.client_id = cd.client_id AND e.status ILIKE 'Completed'
          )
          ${locationFilter("cd")}
          ${providerFilter("cd")}
        LIMIT 500
      `
    );
  }

  return rows.map(toPatient);
}

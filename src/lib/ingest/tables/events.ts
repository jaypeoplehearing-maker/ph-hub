import {
  parseCsvBuffer,
  parseBool,
  parseDate,
} from "@/lib/ingest/parseCsv";
import { prisma } from "@/lib/prisma";

export async function ingestEvents(buffer: Buffer): Promise<number> {
  await prisma.$executeRaw`TRUNCATE TABLE events RESTART IDENTITY CASCADE`;

  const total = await parseCsvBuffer(
    buffer,
    (r) => ({
      branchId:         r["branch_id"] ?? "",
      eventId:          r["event_id"] ?? "",
      eventType:        r["event_type"] || null,
      startTime:        parseDate(r["start_time"]),
      endTime:          parseDate(r["end_time"]),
      clientId:         r["client_id"] || null,
      description:      r["description"] || null,
      notes:            r["notes"] || null,
      status:           r["status"] || null,
      practitioner:     r["practitioner"] || null,
      locationName:     r["location_name"] || null,
      arrivedTime:      parseDate(r["arrived_time"]),
      completedTime:    parseDate(r["completed_time"]),
      createdTime:      parseDate(r["created_time"]),
      salesOpportunity: parseBool(r["sales_opportunity"]),
      referrerType:     r["referrer_type"] || null,
      referralSource:   r["referral_source"] || null,
      creatorId:        r["creator_id"] || null,
      unaidable:        parseBool(r["unaidable"]),
      thirdPartyPresent: parseBool(r["third_party_present"]),
      onlineBooking:    parseBool(r["online_booking"]),
    }),
    async (batch) => {
      await prisma.event.createMany({
        data: batch,
        skipDuplicates: true,
      });
    }
  );

  return total;
}

import { parseCsvBuffer } from "@/lib/ingest/parseCsv";
import { prisma } from "@/lib/prisma";

export async function ingestLocation(buffer: Buffer): Promise<number> {
  await prisma.$executeRaw`TRUNCATE TABLE locations RESTART IDENTITY CASCADE`;

  const total = await parseCsvBuffer(
    buffer,
    (r) => ({
      branchId:         r["branch_id"] ?? "",
      tripId:           r["trip_id"] ?? "",
      tripName:         r["trip_name"] || null,
      unit:             r["unit"] || null,
      streetNo:         r["street_no"] || null,
      streetName:       r["street_name"] || null,
      city:             r["city"] || null,
      province:         r["province"] || null,
      postalCode:       r["postal_code"] || null,
      telephoneNo:      r["telephone_no"] || null,
      faxNo:            r["fax_no"] || null,
      locationId:       r["location_id"] || null,
      locationName:     r["location_name"] || null,
      locationTimezone: r["location_timezone"] || null,
      companyName:      r["company_name"] || null,
    }),
    async (batch) => {
      await prisma.location.createMany({
        data: batch,
        skipDuplicates: true,
      });
    }
  );

  return total;
}

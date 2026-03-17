import { parseCsvBuffer, parseBool } from "@/lib/ingest/parseCsv";
import { prisma } from "@/lib/prisma";

export async function ingestBlueprintUsers(buffer: Buffer): Promise<number> {
  await prisma.$executeRaw`TRUNCATE TABLE blueprint_users RESTART IDENTITY CASCADE`;

  const total = await parseCsvBuffer(
    buffer,
    (r) => ({
      branchId:                    r["branch_id"] ?? "",
      userId:                      r["user_id"] ?? "",
      username:                    r["username"] || null,
      firstname:                   r["firstname"] || null,
      lastname:                    r["lastname"] || null,
      qualifications:              r["qualifications"] || null,
      jobTitle:                    r["job_title"] || null,
      active:                      parseBool(r["active"]),
      defaultSchedulingLocationId: r["default_scheduling_location_id"] || null,
      emailAddress:                r["email_address"] || null,
    }),
    async (batch) => {
      await prisma.blueprintUser.createMany({
        data: batch,
        skipDuplicates: true,
      });
    }
  );

  return total;
}

import {
  parseCsvBuffer,
  parseDate,
} from "@/lib/ingest/parseCsv";
import { prisma } from "@/lib/prisma";

export async function ingestClientRecall(buffer: Buffer): Promise<number> {
  await prisma.$executeRaw`TRUNCATE TABLE client_recalls RESTART IDENTITY CASCADE`;

  const total = await parseCsvBuffer(
    buffer,
    (r) => ({
      branchId:   r["branch_id"] ?? "",
      clientId:   r["client_id"] ?? "",
      recallDate: parseDate(r["recall_date"]),
      recallType: r["recall_type"] || null,
    }),
    async (batch) => {
      await prisma.clientRecall.createMany({
        data: batch,
        skipDuplicates: true,
      });
    }
  );

  return total;
}

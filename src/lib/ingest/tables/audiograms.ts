import {
  parseCsvBuffer,
  parseDate,
  parseInt2,
} from "@/lib/ingest/parseCsv";
import { prisma } from "@/lib/prisma";

export async function ingestAudiograms(buffer: Buffer): Promise<number> {
  await prisma.$executeRaw`TRUNCATE TABLE audiograms RESTART IDENTITY CASCADE`;

  const total = await parseCsvBuffer(
    buffer,
    (r) => ({
      branchId:                  r["branch_id"] ?? "",
      clientId:                  r["client_id"] ?? "",
      entryId:                   r["entry_id"] ?? "",
      entryDate:                 parseDate(r["entry_date"]),
      user:                      r["user"] || null,
      hearingLossSeverityLeft:   parseInt2(r["hearing_loss_severity_left"]),
      leftEarLossSeverity:       r["left_ear_loss_severity"] || null,
      hearingLossSeverityRight:  parseInt2(r["hearing_loss_severity_right"]),
      rightEarLossSeverity:      r["right_ear_loss_severity"] || null,
      leftEarLossType:           r["left_ear_loss_type"] || null,
      rightEarLossType:          r["right_ear_loss_type"] || null,
      leftEarLossShape:          r["left_ear_loss_shape"] || null,
      rightEarLossShape:         r["right_ear_loss_shape"] || null,
      testMethod:                r["test_method"] || null,
      noahActionDate:            parseDate(r["noah_action_date"]),
    }),
    async (batch) => {
      await prisma.audiogram.createMany({
        data: batch,
        skipDuplicates: true,
      });
    }
  );

  return total;
}

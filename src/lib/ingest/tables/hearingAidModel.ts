import {
  parseCsvBuffer,
  parseBool,
  parseDecimal,
} from "@/lib/ingest/parseCsv";
import { prisma } from "@/lib/prisma";

export async function ingestHearingAidModels(buffer: Buffer): Promise<number> {
  await prisma.$executeRaw`TRUNCATE TABLE hearing_aid_models RESTART IDENTITY CASCADE`;

  const total = await parseCsvBuffer(
    buffer,
    (r) => ({
      branchId:    r["branch_id"] ?? "",
      vendorName:  r["vendor_name"] || null,
      modelName:   r["model_name"] || null,
      catalogNo:   r["catalog_no"] || null,
      vendorPrice: parseDecimal(r["vendor_price"]),
      clientPrice: parseDecimal(r["client_price"]),
      active:      parseBool(r["active"]),
      isHearingAid: parseBool(r["is_hearing_aid"]),
    }),
    async (batch) => {
      await prisma.hearingAidModel.createMany({
        data: batch,
        skipDuplicates: true,
      });
    }
  );

  return total;
}

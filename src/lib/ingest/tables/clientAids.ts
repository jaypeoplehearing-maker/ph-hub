import {
  parseCsvBuffer,
  parseDate,
  parseDecimal,
} from "@/lib/ingest/parseCsv";
import { prisma } from "@/lib/prisma";

export async function ingestClientAids(buffer: Buffer): Promise<number> {
  await prisma.$executeRaw`TRUNCATE TABLE client_aids RESTART IDENTITY CASCADE`;

  const total = await parseCsvBuffer(
    buffer,
    (r) => ({
      branchId:             r["branch_id"] ?? "",
      clientId:             r["client_id"] ?? "",
      clientAidId:          r["client_aid_id"] ?? "",
      vendorName:           r["vendor_name"] || null,
      modelName:            r["model_name"] || null,
      side:                 r["side"] || null,
      serialNumber:         r["serial_number"] || null,
      purchaseDate:         parseDate(r["purchase_date"]),
      warrantyExpiryDate:   parseDate(r["warranty_expiry_date"]),
      lossAndDamageWarranty: parseDate(r["loss_and_damage_warranty"]),
      color:                r["color"] || null,
      sizeName:             r["size_name"] || null,
      status:               r["status"] || null,
      clientPrice:          parseDecimal(r["client_price"]),
      orderDate:            parseDate(r["order_date"]),
      receivedDate:         parseDate(r["received_date"]),
      returnedTime:         parseDate(r["returned_time"]),
      notes:                r["notes"] || null,
      servicePlanName:      r["service_plan_name"] || null,
      servicePlanExpiryDate: parseDate(r["service_plan_expiry_date"]),
    }),
    async (batch) => {
      await prisma.clientAid.createMany({
        data: batch,
        skipDuplicates: true,
      });
    }
  );

  return total;
}

import {
  parseCsvBuffer,
  parseBool,
  parseDate,
  parseDecimal,
} from "@/lib/ingest/parseCsv";
import { prisma } from "@/lib/prisma";

export async function ingestInvoiceMaster(buffer: Buffer): Promise<number> {
  await prisma.$executeRaw`TRUNCATE TABLE invoice_master RESTART IDENTITY CASCADE`;

  const total = await parseCsvBuffer(
    buffer,
    (r) => ({
      branchId:      r["branch_id"] ?? "",
      clientId:      r["client_id"] ?? "",
      orderId:       r["order_id"] ?? "",
      invoiceDate:   parseDate(r["Invoice Date"]),
      invoiceNumber: r["Invoice Number"] || null,
      location:      r["Location"] || null,
      provider:      r["Provider"] || null,
      orderTotal:    parseDecimal(r["Order Total (with tax)"]),
      totalTax:      parseDecimal(r["Total Tax"]),
      returned:      parseBool(r["Returned"]),
      amountReturned: null,
      referrerType:  r["referrer_type"] || null,
      referralSource: r["referral_source"] || null,
    }),
    async (batch) => {
      await prisma.invoiceMaster.createMany({
        data: batch,
        skipDuplicates: true,
      });
    }
  );

  return total;
}

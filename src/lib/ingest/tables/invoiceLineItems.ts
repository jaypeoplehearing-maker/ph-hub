import {
  parseCsvBuffer,
  parseDate,
  parseDecimal,
  parseInt2,
} from "@/lib/ingest/parseCsv";
import { prisma } from "@/lib/prisma";

export async function ingestInvoiceLineItems(buffer: Buffer): Promise<number> {
  await prisma.$executeRaw`TRUNCATE TABLE invoice_line_items RESTART IDENTITY CASCADE`;

  const total = await parseCsvBuffer(
    buffer,
    (r) => ({
      branchId:       r["branch_id"] ?? "",
      orderId:        r["order_id"] ?? "",
      invoiceDate:    parseDate(r["invoice_date"]),
      invoiceNumber:  r["invoice_number"] || null,
      clientId:       r["client_id"] ?? "",
      item:           r["item"] || null,
      quantity:       parseInt2(r["quantity"]),
      price:          parseDecimal(r["price"]),
      discount:       parseDecimal(r["discount"]),
      discountReason: r["discount_reason"] || null,
      cost:           parseDecimal(r["cost"]),
      tax:            parseDecimal(r["tax"]),
      haSide:         r["ha_side"] || null,
      serialNumber:   r["serial_number"] || null,
      incomeAccount:  r["income_account"] || null,
      expenseAccount: r["expense_account"] || null,
      catalogNo:      r["catalog_no"] || null,
      clientAidId:    r["client_aid_id"] || null,
      itemType:       r["item_type"] || null,
    }),
    async (batch) => {
      await prisma.invoiceLineItem.createMany({
        data: batch,
        skipDuplicates: true,
      });
    }
  );

  return total;
}

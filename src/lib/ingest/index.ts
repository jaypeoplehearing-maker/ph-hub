import { prisma } from "@/lib/prisma";
import { getLatestZipKey, downloadZip } from "@/lib/s3";
import { extractZip } from "@/lib/ingest/decryptZip";
import { ingestLocation } from "@/lib/ingest/tables/location";
import { ingestBlueprintUsers } from "@/lib/ingest/tables/blueprintUser";
import { ingestInvoiceMaster } from "@/lib/ingest/tables/invoiceMaster";
import { ingestInvoiceLineItems } from "@/lib/ingest/tables/invoiceLineItems";
import { ingestEvents } from "@/lib/ingest/tables/events";
import { ingestClientDemographics } from "@/lib/ingest/tables/clientDemographics";
import { ingestAudiograms } from "@/lib/ingest/tables/audiograms";
import { ingestClientRecall } from "@/lib/ingest/tables/clientRecall";
import { ingestClientAids } from "@/lib/ingest/tables/clientAids";
import { ingestHearingAidModels } from "@/lib/ingest/tables/hearingAidModel";

/** Resolve a CSV buffer from the extracted files map, trying multiple name variants. */
function resolveBuffer(
  files: Map<string, Buffer>,
  ...candidates: string[]
): Buffer | null {
  for (const name of candidates) {
    if (files.has(name)) return files.get(name)!;
  }
  return null;
}

export interface IngestionResult {
  success: boolean;
  dataThrough: Date | null;
  rowCounts: Record<string, number>;
  error?: string;
}

export async function runIngestion(
  triggeredBy: string = "manual"
): Promise<IngestionResult> {
  // 1. Create IngestRun record with status "running"
  const run = await prisma.ingestRun.create({
    data: { status: "running", triggeredBy },
  });

  const rowCounts: Record<string, number> = {};
  let dataThrough: Date | null = null;
  let s3Key: string | null = null;

  try {
    // 2. Get latest ZIP key from S3
    s3Key = await getLatestZipKey();
    if (!s3Key) throw new Error("No ZIP file found in S3 bucket");

    // 3. Download ZIP buffer
    const zipBuffer = await downloadZip(s3Key);

    // 4. Extract ZIP with password from env
    const password = process.env.BLUEPRINT_ZIP_PASSWORD ?? "";
    const { files, dataThrough: dt } = await extractZip(zipBuffer, password);
    dataThrough = dt;

    // 5. Ingest each table in dependency order
    const locationBuf = resolveBuffer(files, "Location");
    if (locationBuf) {
      rowCounts.location = await ingestLocation(locationBuf);
    } else {
      console.warn("[ingest] Location CSV not found in ZIP — skipping");
    }

    const userBuf = resolveBuffer(files, "User", "Users", "BlueprintUser");
    if (userBuf) {
      rowCounts.blueprintUser = await ingestBlueprintUsers(userBuf);
    } else {
      console.warn("[ingest] User CSV not found in ZIP — skipping");
    }

    const invoiceMasterBuf = resolveBuffer(
      files,
      "InvoiceMaster",
      "Invoice_Master",
      "InvoiceMasters"
    );
    if (invoiceMasterBuf) {
      rowCounts.invoiceMaster = await ingestInvoiceMaster(invoiceMasterBuf);
    } else {
      console.warn("[ingest] InvoiceMaster CSV not found in ZIP — skipping");
    }

    const invoiceLineItemsBuf = resolveBuffer(
      files,
      "InvoiceLineItems",
      "Invoice_Line_Items",
      "InvoiceLineItem"
    );
    if (invoiceLineItemsBuf) {
      rowCounts.invoiceLineItems = await ingestInvoiceLineItems(invoiceLineItemsBuf);
    } else {
      console.warn("[ingest] InvoiceLineItems CSV not found in ZIP — skipping");
    }

    const eventsBuf = resolveBuffer(files, "Events", "Event");
    if (eventsBuf) {
      rowCounts.events = await ingestEvents(eventsBuf);
    } else {
      console.warn("[ingest] Events CSV not found in ZIP — skipping");
    }

    const clientDemoBuf = resolveBuffer(
      files,
      "ClientDemographics",
      "Client_Demographics",
      "ClientDemographic"
    );
    if (clientDemoBuf) {
      rowCounts.clientDemographics = await ingestClientDemographics(clientDemoBuf);
    } else {
      console.warn("[ingest] ClientDemographics CSV not found in ZIP — skipping");
    }

    const audiogramsBuf = resolveBuffer(files, "Audiograms", "Audiogram");
    if (audiogramsBuf) {
      rowCounts.audiograms = await ingestAudiograms(audiogramsBuf);
    } else {
      console.warn("[ingest] Audiograms CSV not found in ZIP — skipping");
    }

    const clientRecallBuf = resolveBuffer(
      files,
      "ClientRecall",
      "Client_Recall",
      "ClientRecalls"
    );
    if (clientRecallBuf) {
      rowCounts.clientRecall = await ingestClientRecall(clientRecallBuf);
    } else {
      console.warn("[ingest] ClientRecall CSV not found in ZIP — skipping");
    }

    const clientAidsBuf = resolveBuffer(
      files,
      "ClientAids",
      "Client_Aids",
      "ClientAid"
    );
    if (clientAidsBuf) {
      rowCounts.clientAids = await ingestClientAids(clientAidsBuf);
    } else {
      console.warn("[ingest] ClientAids CSV not found in ZIP — skipping");
    }

    const hearingAidModelBuf = resolveBuffer(
      files,
      "HearingAidModel",
      "HearingAidModels",
      "Hearing_Aid_Model"
    );
    if (hearingAidModelBuf) {
      rowCounts.hearingAidModels = await ingestHearingAidModels(hearingAidModelBuf);
    } else {
      console.warn("[ingest] HearingAidModel CSV not found in ZIP — skipping");
    }

    // 6. Mark run as success
    await prisma.ingestRun.update({
      where: { id: run.id },
      data: {
        status: "success",
        completedAt: new Date(),
        s3Key,
        dataThrough,
        rowCounts,
      },
    });

    return { success: true, dataThrough, rowCounts };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);

    // 7. Mark run as failed
    await prisma.ingestRun.update({
      where: { id: run.id },
      data: {
        status: "failed",
        completedAt: new Date(),
        s3Key,
        errorMessage: message,
        rowCounts,
      },
    });

    throw err;
  }
}

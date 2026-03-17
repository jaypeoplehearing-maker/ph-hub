import { NextRequest, NextResponse } from "next/server";
import { runIngestion } from "@/lib/ingest";

// Allow up to 5 minutes for the full ingestion pipeline
export const maxDuration = 300;

export async function POST(req: NextRequest): Promise<NextResponse> {
  // Auth check: require Bearer token matching INGEST_SECRET
  const authHeader = req.headers.get("Authorization") ?? "";
  const ingestSecret = process.env.INGEST_SECRET;

  if (!ingestSecret) {
    return NextResponse.json(
      { success: false, error: "INGEST_SECRET is not configured" },
      { status: 500 }
    );
  }

  const expectedToken = `Bearer ${ingestSecret}`;
  if (authHeader !== expectedToken) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const result = await runIngestion("cron");
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

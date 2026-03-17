import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  getSegmentCounts,
  getSegmentPatients,
  type SegmentId,
} from "@/lib/queries/segments";

const VALID_SEGMENT_IDS: SegmentId[] = [
  "olderHearingAids",
  "testedNotTreated",
  "createdNotBooked",
  "noContact12Months",
  "singleDevice",
  "cancelledNotRebooked",
  "recallDue",
  "referredNeverShowed",
];

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;
  const segmentId = searchParams.get("segmentId") as SegmentId | null;

  try {
    if (segmentId) {
      if (!VALID_SEGMENT_IDS.includes(segmentId)) {
        return NextResponse.json({ error: "Invalid segmentId" }, { status: 400 });
      }
      const patients = await getSegmentPatients(segmentId, { location, provider });
      return NextResponse.json({ patients });
    }

    const segments = await getSegmentCounts({ location, provider });
    return NextResponse.json({ segments });
  } catch (error) {
    console.error("Error fetching segments data:", error);
    return NextResponse.json(
      { error: "Failed to fetch segments data" },
      { status: 500 }
    );
  }
}

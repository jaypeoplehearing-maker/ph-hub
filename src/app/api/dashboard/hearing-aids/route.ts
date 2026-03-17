import { NextRequest, NextResponse } from "next/server";
import { getHearingAidsData } from "@/lib/queries/hearingAids";
import { auth } from "@/auth";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;
  const manufacturer = searchParams.get("manufacturer") ?? undefined;
  const techLevel = searchParams.get("techLevel") ?? undefined;

  const periodStartParam = searchParams.get("periodStart");
  const periodEndParam = searchParams.get("periodEnd");
  const aspMinParam = searchParams.get("aspMin");
  const aspMaxParam = searchParams.get("aspMax");

  const periodStart = periodStartParam ? new Date(periodStartParam) : undefined;
  const periodEnd = periodEndParam ? new Date(periodEndParam) : undefined;
  const aspMin = aspMinParam ? parseFloat(aspMinParam) : undefined;
  const aspMax = aspMaxParam ? parseFloat(aspMaxParam) : undefined;

  if (periodStart && isNaN(periodStart.getTime())) {
    return NextResponse.json({ error: "Invalid periodStart date" }, { status: 400 });
  }
  if (periodEnd && isNaN(periodEnd.getTime())) {
    return NextResponse.json({ error: "Invalid periodEnd date" }, { status: 400 });
  }

  try {
    const data = await getHearingAidsData({
      location,
      provider,
      manufacturer,
      techLevel,
      periodStart,
      periodEnd,
      aspMin,
      aspMax,
    });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching hearing aids data:", error);
    return NextResponse.json(
      { error: "Failed to fetch hearing aids data" },
      { status: 500 }
    );
  }
}

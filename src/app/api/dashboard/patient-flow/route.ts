import { NextRequest, NextResponse } from "next/server";
import { getPatientFlowKpis, getScheduleCalendarData } from "@/lib/queries/patientFlow";
import { auth } from "@/auth";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;

  const now = new Date();
  const yearParam = searchParams.get("year");
  const monthParam = searchParams.get("month");
  const year = yearParam ? parseInt(yearParam, 10) : now.getFullYear();
  const month = monthParam ? parseInt(monthParam, 10) : now.getMonth() + 1;

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    return NextResponse.json({ error: "Invalid year or month" }, { status: 400 });
  }

  try {
    const [kpis, calendar] = await Promise.all([
      getPatientFlowKpis({ location, provider }),
      getScheduleCalendarData(year, month, { location, provider }),
    ]);

    return NextResponse.json({ kpis, calendar });
  } catch (error) {
    console.error("Error fetching patient flow data:", error);
    return NextResponse.json(
      { error: "Failed to fetch patient flow data" },
      { status: 500 }
    );
  }
}

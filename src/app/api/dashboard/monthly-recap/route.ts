import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getMonthlyRecapData } from "@/lib/queries/monthlyRecap";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const yearParam = searchParams.get("year");
  const monthParam = searchParams.get("month");
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;

  const year = yearParam ? parseInt(yearParam, 10) : now.getFullYear();
  const month = monthParam ? parseInt(monthParam, 10) : now.getMonth() + 1;

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    return NextResponse.json(
      { error: "Invalid year or month" },
      { status: 400 }
    );
  }

  try {
    const data = await getMonthlyRecapData(year, month, { location, provider });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching monthly recap data:", error);
    return NextResponse.json(
      { error: "Failed to fetch monthly recap data" },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getHomeKpis } from "@/lib/queries/homeKpis";
import { auth } from "@/auth";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;

  try {
    const data = await getHomeKpis({ location, provider });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching home KPIs:", error);
    return NextResponse.json(
      { error: "Failed to fetch KPI data" },
      { status: 500 }
    );
  }
}

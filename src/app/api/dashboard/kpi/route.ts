import { NextRequest, NextResponse } from "next/server";
import { getKpiCenterData } from "@/lib/queries/kpiCenter";
import { auth } from "@/auth";

type KpiTab = "flash" | "sales" | "funnel" | "effectiveness" | "managed_care" | "patient_flow";

const VALID_TABS: KpiTab[] = ["flash", "sales", "funnel", "effectiveness", "managed_care", "patient_flow"];

function isValidTab(tab: string): tab is KpiTab {
  return VALID_TABS.includes(tab as KpiTab);
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const tabParam = searchParams.get("tab") ?? "flash";
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;

  if (!isValidTab(tabParam)) {
    return NextResponse.json(
      { error: `Invalid tab. Must be one of: ${VALID_TABS.join(", ")}` },
      { status: 400 }
    );
  }

  try {
    const data = await getKpiCenterData({ location, provider }, tabParam);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching KPI center data:", error);
    return NextResponse.json(
      { error: "Failed to fetch KPI data" },
      { status: 500 }
    );
  }
}

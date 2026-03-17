import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  getRecallKpis,
  getRecallByType,
  getRecallTrend,
  getRecallByClinic,
} from "@/lib/queries/recall";
import {
  getMtdRange,
  getQtdRange,
  getYtdRange,
} from "@/lib/utils/dateHelpers";
import { subDays, startOfDay, endOfDay, parseISO } from "date-fns";

function parseDateRange(
  preset: string | null,
  customStart: string | null,
  customEnd: string | null
): { start: Date; end: Date } {
  const now = new Date();
  if (preset === "last30") {
    return { start: startOfDay(subDays(now, 30)), end: endOfDay(now) };
  }
  if (preset === "qtd") return getQtdRange();
  if (preset === "ytd") return getYtdRange();
  if (preset === "custom" && customStart && customEnd) {
    return {
      start: startOfDay(parseISO(customStart)),
      end: endOfDay(parseISO(customEnd)),
    };
  }
  // Default: MTD
  return getMtdRange();
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const preset = searchParams.get("preset");
  const customStart = searchParams.get("start");
  const customEnd = searchParams.get("end");
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;
  const recallType = searchParams.get("recallType") ?? undefined;

  const { start, end } = parseDateRange(preset, customStart, customEnd);
  const filters = { location, provider, recallType };

  try {
    const [kpis, byType, trend, byClinic] = await Promise.all([
      getRecallKpis(start, end, filters),
      getRecallByType(start, end, filters),
      getRecallTrend(12),
      getRecallByClinic(start, end),
    ]);

    return NextResponse.json({ kpis, byType, trend, byClinic });
  } catch (error) {
    console.error("Error fetching recall data:", error);
    return NextResponse.json(
      { error: "Failed to fetch recall data" },
      { status: 500 }
    );
  }
}

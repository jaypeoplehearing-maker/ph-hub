"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  eachDayOfInterval,
  isSameMonth,
  addMonths,
  subMonths,
} from "date-fns";
import TopBar from "@/components/layout/TopBar";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatNumber } from "@/lib/utils/dateHelpers";

type CalendarDay = {
  date: string;
  opportunities: number;
  booked: number;
};

type PatientFlowKpis = {
  newPatients: number;
  existingPatients: number;
  totalOpps: number;
  booked: number;
  bookingRate: number;
  completionRate: number;
};

type PatientFlowResponse = {
  kpis: PatientFlowKpis;
  calendar: CalendarDay[];
};

function intensityColor(opportunities: number): string {
  if (opportunities === 0) return "bg-slate-50";
  if (opportunities <= 2) return "bg-teal-100";
  if (opportunities <= 5) return "bg-teal-200";
  if (opportunities <= 10) return "bg-teal-400";
  return "bg-teal-600";
}

function intensityTextColor(opportunities: number): string {
  if (opportunities > 10) return "text-white";
  return "text-slate-700";
}

function KpiStatCard({
  label,
  value,
  subValue,
}: {
  label: string;
  value: string;
  subValue?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 mb-1">{label}</p>
      <p className="text-2xl font-bold text-ph-slate">{value}</p>
      {subValue && <p className="mt-1 text-xs text-slate-400">{subValue}</p>}
    </div>
  );
}

export default function PatientFlowPage() {
  const searchParams = useSearchParams();
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;

  const [viewDate, setViewDate] = useState(new Date());
  const [data, setData] = useState<PatientFlowResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        year: String(viewDate.getFullYear()),
        month: String(viewDate.getMonth() + 1),
      });
      if (location) params.set("location", location);
      if (provider) params.set("provider", provider);
      const res = await fetch(`/api/dashboard/patient-flow?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load data");
      const json = (await res.json()) as PatientFlowResponse;
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [viewDate, location, provider]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Build calendar grid (5–6 rows × 7 cols)
  const monthStart = startOfMonth(viewDate);
  const monthEnd = endOfMonth(viewDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const gridDays = eachDayOfInterval({
    start: gridStart,
    end: endOfMonth(monthEnd),
  });
  // Pad to full weeks
  const weeksNeeded = Math.ceil(gridDays.length / 7);
  const totalDays = weeksNeeded * 7;
  while (gridDays.length < totalDays) {
    const last = gridDays[gridDays.length - 1];
    const next = new Date(last);
    next.setDate(next.getDate() + 1);
    gridDays.push(next);
  }

  const calMap = new Map<string, CalendarDay>();
  if (data?.calendar) {
    for (const d of data.calendar) {
      calMap.set(d.date, d);
    }
  }

  const DOW_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Patient Flow" />
      <div className="flex-1 p-6 overflow-y-auto">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            <button onClick={fetchData} className="ml-3 underline">Retry</button>
          </div>
        )}

        <div className="flex gap-6 flex-col xl:flex-row">
          {/* Calendar */}
          <div className="flex-1">
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              {/* Calendar header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <h2 className="text-base font-semibold text-ph-slate">
                  {format(viewDate, "MMMM yyyy")}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setViewDate((d) => subMonths(d, 1))}
                    className="rounded-lg p-1.5 hover:bg-slate-100 transition-colors"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="h-4 w-4 text-slate-600" />
                  </button>
                  <button
                    onClick={() => setViewDate(new Date())}
                    className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setViewDate((d) => addMonths(d, 1))}
                    className="rounded-lg p-1.5 hover:bg-slate-100 transition-colors"
                    aria-label="Next month"
                  >
                    <ChevronRight className="h-4 w-4 text-slate-600" />
                  </button>
                </div>
              </div>

              {/* Day labels */}
              <div className="grid grid-cols-7 border-b border-slate-100">
                {DOW_LABELS.map((d) => (
                  <div
                    key={d}
                    className="py-2 text-center text-xs font-semibold uppercase tracking-wide text-slate-400"
                  >
                    {d}
                  </div>
                ))}
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-7">
                {loading
                  ? Array.from({ length: 35 }).map((_, i) => (
                      <div
                        key={i}
                        className="aspect-square border-b border-r border-slate-100 p-1.5 animate-pulse bg-slate-50"
                      />
                    ))
                  : gridDays.map((day, i) => {
                      const key = format(day, "yyyy-MM-dd");
                      const entry = calMap.get(key);
                      const inMonth = isSameMonth(day, viewDate);
                      const isToday = key === format(new Date(), "yyyy-MM-dd");

                      return (
                        <div
                          key={i}
                          className={cn(
                            "min-h-[64px] border-b border-r border-slate-100 p-1.5 flex flex-col gap-0.5",
                            !inMonth && "opacity-30",
                            entry && entry.opportunities > 0
                              ? intensityColor(entry.opportunities)
                              : "bg-white"
                          )}
                        >
                          <span
                            className={cn(
                              "text-xs font-medium self-end",
                              isToday
                                ? "flex h-5 w-5 items-center justify-center rounded-full bg-ph-blue text-white"
                                : entry && entry.opportunities > 0
                                ? intensityTextColor(entry.opportunities)
                                : "text-slate-500"
                            )}
                          >
                            {format(day, "d")}
                          </span>
                          {entry && entry.opportunities > 0 && (
                            <div className={cn("text-xs leading-tight", intensityTextColor(entry.opportunities))}>
                              <div>{entry.opportunities} opps</div>
                              {entry.booked > 0 && (
                                <div className="opacity-75">{entry.booked} booked</div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
              </div>

              {/* Legend */}
              <div className="flex items-center gap-3 px-5 py-3 border-t border-slate-100 bg-slate-50">
                <span className="text-xs text-slate-500 font-medium">Intensity:</span>
                {[
                  { label: "0", color: "bg-slate-50 border border-slate-200" },
                  { label: "1–2", color: "bg-teal-100" },
                  { label: "3–5", color: "bg-teal-200" },
                  { label: "6–10", color: "bg-teal-400" },
                  { label: "11+", color: "bg-teal-600" },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-1">
                    <span className={cn("h-3 w-3 rounded-sm", item.color)} />
                    <span className="text-xs text-slate-500">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* KPI Panel */}
          <div className="xl:w-72 space-y-4">
            <h2 className="text-sm font-semibold text-ph-slate">Summary KPIs</h2>

            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-slate-200 bg-white p-5 animate-pulse">
                  <div className="h-3 w-24 rounded bg-slate-200 mb-2" />
                  <div className="h-7 w-20 rounded bg-slate-200" />
                </div>
              ))
            ) : data ? (
              <>
                <KpiStatCard
                  label="New Patients"
                  value={formatNumber(data.kpis.newPatients)}
                  subValue="First-ever visit this period"
                />
                <KpiStatCard
                  label="Existing Patients"
                  value={formatNumber(data.kpis.existingPatients)}
                  subValue="Return visits this period"
                />
                <KpiStatCard
                  label="Total Opportunities"
                  value={formatNumber(data.kpis.totalOpps)}
                />
                <KpiStatCard
                  label="Booked"
                  value={formatNumber(data.kpis.booked)}
                />
                <KpiStatCard
                  label="Booking Rate"
                  value={`${data.kpis.bookingRate.toFixed(1)}%`}
                  subValue="Booked / Total opps"
                />
                <KpiStatCard
                  label="Completion Rate"
                  value={`${data.kpis.completionRate.toFixed(1)}%`}
                  subValue="Completed / Booked"
                />
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

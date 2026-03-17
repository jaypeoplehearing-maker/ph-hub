"use client";

import { useEffect, useState, useCallback } from "react";
import { format, subMonths, addMonths } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";
import TopBar from "@/components/layout/TopBar";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils/dateHelpers";
import { ChevronLeft, ChevronRight } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type MonthlyRecapData = {
  revenue: {
    ha: number;
    nonHa: number;
    total: number;
    haLY: number;
    nonHaLY: number;
    totalLY: number;
  };
  patients: {
    new: number;
    existing: number;
    total: number;
  };
  appointments: {
    opportunities: number;
    booked: number;
    completed: number;
    converted: number;
  };
  byClinic: { clinic: string; revenue: number; revenueLY: number }[];
  funnel: { stage: string; new: number; existing: number }[];
};

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  sub,
  subColor,
}: {
  label: string;
  value: string;
  sub?: string;
  subColor?: "green" | "red" | "neutral";
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 mb-1">
        {label}
      </p>
      <p className="text-2xl font-bold text-ph-slate">{value}</p>
      {sub && (
        <p
          className={cn(
            "mt-1 text-xs font-medium",
            subColor === "green" && "text-emerald-600",
            subColor === "red" && "text-red-500",
            (!subColor || subColor === "neutral") && "text-slate-400"
          )}
        >
          {sub}
        </p>
      )}
    </div>
  );
}

function KpiSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
      <div className="h-3 w-28 rounded bg-slate-200 mb-2" />
      <div className="h-7 w-20 rounded bg-slate-200" />
      <div className="h-3 w-16 rounded bg-slate-200 mt-2" />
    </div>
  );
}

// ─── Funnel Chart (custom horizontal bars) ───────────────────────────────────

function FunnelStageBar({
  stage,
  newVal,
  existingVal,
  maxTotal,
}: {
  stage: string;
  newVal: number;
  existingVal: number;
  maxTotal: number;
}) {
  const total = newVal + existingVal;
  const pctOfMax = maxTotal > 0 ? (total / maxTotal) * 100 : 0;

  return (
    <div className="flex items-center gap-4">
      <span className="w-36 shrink-0 text-right text-xs font-medium text-slate-600">
        {stage}
      </span>
      <div className="flex-1 relative h-9 rounded-lg bg-slate-100 overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 flex"
          style={{ width: `${pctOfMax}%` }}
        >
          <div
            className="bg-ph-blue h-full"
            style={{ width: newVal > 0 ? `${(newVal / total) * 100}%` : "0%" }}
          />
          <div
            className="bg-orange-400 h-full"
            style={{
              width:
                existingVal > 0 ? `${(existingVal / total) * 100}%` : "0%",
            }}
          />
        </div>
        <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white drop-shadow">
          {formatNumber(total)}
        </span>
      </div>
      <span className="w-16 shrink-0 text-xs text-slate-500 text-left">
        {pctOfMax.toFixed(0)}%
      </span>
    </div>
  );
}

// ─── Custom tooltip for clinic chart ─────────────────────────────────────────

type TooltipPayloadEntry = {
  name: string;
  value: number;
  color: string;
};

function ClinicTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg text-xs">
      <p className="font-semibold text-slate-800 mb-1">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex justify-between gap-4">
          <span style={{ color: entry.color }}>{entry.name}</span>
          <span className="font-medium">{formatCurrency(entry.value)}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function MonthlyRecapPage() {
  const now = new Date();
  const [viewDate, setViewDate] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1)
  );
  const [location, setLocation] = useState("");
  const [provider, setProvider] = useState("");
  const [data, setData] = useState<MonthlyRecapData | null>(null);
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

      const res = await fetch(
        `/api/dashboard/monthly-recap?${params.toString()}`
      );
      if (!res.ok) throw new Error("Failed to load data");
      const json = (await res.json()) as MonthlyRecapData;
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

  // Derived values
  const rev = data?.revenue;
  const apt = data?.appointments;
  const pat = data?.patients;

  const conversionRate =
    apt && apt.opportunities > 0
      ? (apt.converted / apt.opportunities) * 100
      : 0;

  const revVsLY =
    rev && rev.totalLY > 0
      ? ((rev.total - rev.totalLY) / rev.totalLY) * 100
      : null;

  const haVsLY =
    rev && rev.haLY > 0
      ? ((rev.ha - rev.haLY) / rev.haLY) * 100
      : null;

  const topClinic =
    data?.byClinic && data.byClinic.length > 0
      ? data.byClinic[0].clinic
      : null;

  const funnelMax =
    data?.funnel && data.funnel.length > 0
      ? (data.funnel[0].new + data.funnel[0].existing)
      : 0;

  const monthLabel = format(viewDate, "MMMM yyyy");

  // Narrative
  function buildNarrative(): string {
    if (!data) return "";
    const haChange =
      haVsLY !== null
        ? ` (${haVsLY >= 0 ? "+" : ""}${haVsLY.toFixed(1)}% vs last year)`
        : "";
    const topStr = topClinic ? ` Top performing clinic: ${topClinic}.` : "";
    return `In ${monthLabel}, People Hearing saw ${formatNumber(
      apt?.opportunities ?? 0
    )} opportunities with a ${conversionRate.toFixed(
      1
    )}% conversion rate. HA revenue was ${formatCurrency(
      rev?.ha ?? 0
    )}${haChange}.${topStr}`;
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Monthly Recap" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Error banner */}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}{" "}
            <button onClick={fetchData} className="ml-3 underline">
              Retry
            </button>
          </div>
        )}

        {/* ── Controls ── */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Month picker */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm">
            <button
              onClick={() => setViewDate((d) => subMonths(d, 1))}
              className="rounded p-1 hover:bg-slate-100 transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4 text-slate-600" />
            </button>
            <span className="min-w-[120px] text-center text-sm font-semibold text-ph-slate">
              {monthLabel}
            </span>
            <button
              onClick={() => setViewDate((d) => addMonths(d, 1))}
              disabled={viewDate >= new Date(now.getFullYear(), now.getMonth(), 1)}
              className="rounded p-1 hover:bg-slate-100 transition-colors disabled:opacity-30"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4 text-slate-600" />
            </button>
          </div>

          {/* Location */}
          <input
            type="text"
            placeholder="Location filter…"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            onBlur={fetchData}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ph-blue/40 w-40"
          />

          {/* Provider */}
          <input
            type="text"
            placeholder="Provider filter…"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            onBlur={fetchData}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ph-blue/40 w-40"
          />
        </div>

        {/* ── Section A: KPI Cards (2 rows) ── */}
        <section>
          <h2 className="mb-3 text-sm font-semibold text-ph-slate">
            Performance Summary — {monthLabel}
          </h2>

          {/* Row 1: Revenue */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-4">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => <KpiSkeleton key={i} />)
            ) : rev ? (
              <>
                <KpiCard
                  label="Total Revenue"
                  value={formatCurrency(rev.total)}
                  sub={
                    revVsLY !== null
                      ? `${formatPercent(revVsLY)} vs last year`
                      : undefined
                  }
                  subColor={
                    revVsLY !== null
                      ? revVsLY >= 0
                        ? "green"
                        : "red"
                      : "neutral"
                  }
                />
                <KpiCard
                  label="HA Revenue"
                  value={formatCurrency(rev.ha)}
                  sub={
                    haVsLY !== null
                      ? `${formatPercent(haVsLY)} vs last year`
                      : undefined
                  }
                  subColor={
                    haVsLY !== null
                      ? haVsLY >= 0
                        ? "green"
                        : "red"
                      : "neutral"
                  }
                />
                <KpiCard
                  label="Non-HA Revenue"
                  value={formatCurrency(rev.nonHa)}
                  sub={
                    rev.nonHaLY > 0
                      ? `${formatPercent(
                          ((rev.nonHa - rev.nonHaLY) / rev.nonHaLY) * 100
                        )} vs last year`
                      : undefined
                  }
                  subColor={
                    rev.nonHaLY > 0
                      ? rev.nonHa >= rev.nonHaLY
                        ? "green"
                        : "red"
                      : "neutral"
                  }
                />
                <KpiCard
                  label="HA Units"
                  value={formatNumber(
                    data?.appointments.converted ?? 0
                  )}
                  sub="Converted (HA sale)"
                />
              </>
            ) : null}
          </div>

          {/* Row 2: Patients & Appointments */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => <KpiSkeleton key={i} />)
            ) : pat && apt ? (
              <>
                <KpiCard
                  label="New Patients"
                  value={formatNumber(pat.new)}
                  sub="First-ever visit this month"
                />
                <KpiCard
                  label="Existing Patients"
                  value={formatNumber(pat.existing)}
                  sub="Return visit this month"
                />
                <KpiCard
                  label="Total Appointments"
                  value={formatNumber(apt.completed)}
                  sub={`of ${formatNumber(apt.booked)} booked`}
                />
                <KpiCard
                  label="Conversion Rate"
                  value={`${conversionRate.toFixed(1)}%`}
                  sub="Converted / Opportunities"
                  subColor={
                    conversionRate >= 30
                      ? "green"
                      : conversionRate >= 15
                      ? "neutral"
                      : "red"
                  }
                />
              </>
            ) : null}
          </div>
        </section>

        {/* ── Section B: Funnel ── */}
        <section>
          <h2 className="mb-3 text-sm font-semibold text-ph-slate">
            Patient Funnel
          </h2>
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-6">
            {/* Legend */}
            <div className="flex items-center gap-4 mb-5 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-ph-blue inline-block" />
                <span className="text-slate-600">New Patients</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-orange-400 inline-block" />
                <span className="text-slate-600">Existing Patients</span>
              </div>
            </div>

            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 animate-pulse">
                    <div className="h-4 w-36 rounded bg-slate-200" />
                    <div className="flex-1 h-9 rounded-lg bg-slate-100" />
                    <div className="h-4 w-12 rounded bg-slate-200" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {(data?.funnel ?? []).map((row) => (
                  <FunnelStageBar
                    key={row.stage}
                    stage={row.stage}
                    newVal={row.new}
                    existingVal={row.existing}
                    maxTotal={funnelMax}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ── Section C: Revenue by Clinic ── */}
        <section>
          <h2 className="mb-3 text-sm font-semibold text-ph-slate">
            Revenue by Clinic — vs Prior Year
          </h2>
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-4">
            {loading ? (
              <div className="h-64 rounded bg-slate-100 animate-pulse" />
            ) : (
              <ResponsiveContainer
                width="100%"
                height={Math.max(200, (data?.byClinic?.length ?? 4) * 52)}
              >
                <BarChart
                  layout="vertical"
                  data={data?.byClinic ?? []}
                  margin={{ top: 4, right: 80, left: 16, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f1f5f9"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
                  />
                  <YAxis
                    type="category"
                    dataKey="clinic"
                    width={140}
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<ClinicTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="revenue"
                    name="Current Month"
                    fill="#2563eb"
                    radius={[0, 3, 3, 0]}
                    barSize={16}
                  >
                    {(data?.byClinic ?? []).map((entry, index) => (
                      <Cell
                        key={`cur-${index}`}
                        fill={entry.revenue >= entry.revenueLY ? "#2563eb" : "#93c5fd"}
                      />
                    ))}
                  </Bar>
                  <Bar
                    dataKey="revenueLY"
                    name="Prior Year"
                    fill="#cbd5e1"
                    radius={[0, 3, 3, 0]}
                    barSize={16}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* ── Section D: Narrative ── */}
        <section>
          <h2 className="mb-3 text-sm font-semibold text-ph-slate">
            Monthly Narrative
          </h2>
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm px-6 py-5">
            {loading ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-4 w-full rounded bg-slate-200" />
                <div className="h-4 w-3/4 rounded bg-slate-200" />
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-slate-700">
                {buildNarrative()}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState, useCallback } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  ResponsiveContainer,
} from "recharts";
import TopBar from "@/components/layout/TopBar";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatNumber } from "@/lib/utils/dateHelpers";

// ─── Types ────────────────────────────────────────────────────────────────────

type RecallKpis = {
  totalRecalled: number;
  booked: number;
  bookingRate: number;
  completed: number;
  showRate: number;
  openRecall: number;
};

type RecallByTypeRow = {
  recallType: string;
  booked: number;
  completed: number;
  showRate: number;
  haRevenue: number;
  nonHaRevenue: number;
  totalRevenue: number;
};

type RecallTrendRow = {
  month: string;
  recalled: number;
  booked: number;
  bookingRate: number;
};

type RecallClinicRow = {
  recallType: string;
  recalled: number;
  booked: number;
  bookingPct: number;
  completed: number;
  showPct: number;
  revenue: number;
};

type RecallData = {
  kpis: RecallKpis;
  byType: RecallByTypeRow[];
  trend: RecallTrendRow[];
  byClinic: RecallClinicRow[];
};

// ─── Preset options ───────────────────────────────────────────────────────────

const PRESETS = [
  { label: "MTD", value: "mtd" },
  { label: "Last 30 Days", value: "last30" },
  { label: "QTD", value: "qtd" },
  { label: "YTD", value: "ytd" },
  { label: "Custom", value: "custom" },
] as const;

type Preset = (typeof PRESETS)[number]["value"];

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-white p-5 shadow-sm",
        highlight ? "border-ph-blue/30 bg-ph-blue/5" : "border-slate-200"
      )}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 mb-1">
        {label}
      </p>
      <p className="text-2xl font-bold text-ph-slate">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function KpiSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
      <div className="h-3 w-28 rounded bg-slate-200 mb-2" />
      <div className="h-7 w-20 rounded bg-slate-200" />
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function RecallPage() {
  const [preset, setPreset] = useState<Preset>("mtd");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [location, setLocation] = useState("");
  const [provider, setProvider] = useState("");
  const [recallType, setRecallType] = useState("");
  const [data, setData] = useState<RecallData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ preset });
      if (preset === "custom" && customStart && customEnd) {
        params.set("start", customStart);
        params.set("end", customEnd);
      }
      if (location) params.set("location", location);
      if (provider) params.set("provider", provider);
      if (recallType) params.set("recallType", recallType);

      const res = await fetch(`/api/dashboard/recall?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load data");
      const json = (await res.json()) as RecallData;
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [preset, customStart, customEnd, location, provider, recallType]);

  useEffect(() => {
    if (preset !== "custom" || (customStart && customEnd)) {
      fetchData();
    }
  }, [fetchData, preset, customStart, customEnd]);

  const kpis = data?.kpis;

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Recall Report" />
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

        {/* ── Filters ── */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Preset pills */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
            {PRESETS.map((p) => (
              <button
                key={p.value}
                onClick={() => setPreset(p.value)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  preset === p.value
                    ? "bg-ph-blue text-white"
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom date range */}
          {preset === "custom" && (
            <>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-ph-blue/40"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-ph-blue/40"
              />
            </>
          )}

          {/* Location */}
          <input
            type="text"
            placeholder="Location filter…"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            onBlur={fetchData}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ph-blue/40 w-40"
          />

          {/* Provider */}
          <input
            type="text"
            placeholder="Provider filter…"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            onBlur={fetchData}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ph-blue/40 w-40"
          />

          {/* Recall Type */}
          <input
            type="text"
            placeholder="Recall type…"
            value={recallType}
            onChange={(e) => setRecallType(e.target.value)}
            onBlur={fetchData}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ph-blue/40 w-36"
          />
        </div>

        {/* ── Section A: KPI Cards ── */}
        <section>
          <h2 className="mb-3 text-sm font-semibold text-ph-slate">
            Performance Overview
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => <KpiSkeleton key={i} />)
            ) : kpis ? (
              <>
                <KpiCard
                  label="Total Recalled"
                  value={formatNumber(kpis.totalRecalled)}
                  sub="Distinct clients in period"
                />
                <KpiCard
                  label="Appointments Booked"
                  value={formatNumber(kpis.booked)}
                  sub="Recall-attributed bookings"
                />
                <KpiCard
                  label="Booking Rate"
                  value={`${kpis.bookingRate.toFixed(1)}%`}
                  sub="Booked / Recalled"
                  highlight
                />
                <KpiCard
                  label="Appointments Completed"
                  value={formatNumber(kpis.completed)}
                  sub="Status = Completed"
                />
                <KpiCard
                  label="Show Rate"
                  value={`${kpis.showRate.toFixed(1)}%`}
                  sub="Completed / Booked"
                  highlight
                />
                <KpiCard
                  label="Open Recall"
                  value={formatNumber(kpis.openRecall)}
                  sub="Recalled, no booking yet"
                />
              </>
            ) : null}
          </div>
        </section>

        {/* ── Section B: Recall by Appointment Type ── */}
        <section>
          <h2 className="mb-3 text-sm font-semibold text-ph-slate">
            Recall by Appointment Type
          </h2>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {/* Table */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50">
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Recall Type
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Booked
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Completed
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Show Rate
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        HA Sales
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Non-HA
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Total Rev
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <tr
                          key={i}
                          className="border-b border-slate-100 animate-pulse"
                        >
                          {Array.from({ length: 7 }).map((__, j) => (
                            <td key={j} className="px-4 py-3">
                              <div className="h-3 rounded bg-slate-200" />
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : data?.byType && data.byType.length > 0 ? (
                      data.byType.map((row) => (
                        <tr
                          key={row.recallType}
                          className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                        >
                          <td className="px-4 py-3 font-medium text-slate-800">
                            {row.recallType}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-700">
                            {formatNumber(row.booked)}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-700">
                            {formatNumber(row.completed)}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-700">
                            {row.showRate.toFixed(1)}%
                          </td>
                          <td className="px-4 py-3 text-right text-slate-700">
                            {formatCurrency(row.haRevenue)}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-700">
                            {formatCurrency(row.nonHaRevenue)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-800">
                            {formatCurrency(row.totalRevenue)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-8 text-center text-sm text-slate-400"
                        >
                          No data for selected period
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Grouped bar chart */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Booked vs Completed by Type
              </p>
              {loading ? (
                <div className="h-64 rounded bg-slate-100 animate-pulse" />
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart
                    data={data?.byType ?? []}
                    margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="recallType"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "8px",
                        border: "1px solid #e2e8f0",
                        fontSize: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar
                      dataKey="booked"
                      name="Booked"
                      fill="#2563eb"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="completed"
                      name="Completed"
                      fill="#10b981"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </section>

        {/* ── Section C: Trend Chart ── */}
        <section>
          <h2 className="mb-3 text-sm font-semibold text-ph-slate">
            12-Month Trend
          </h2>
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-4">
            {loading ? (
              <div className="h-64 rounded bg-slate-100 animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart
                  data={data?.trend ?? []}
                  margin={{ top: 4, right: 24, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tickFormatter={(v: number) => `${v.toFixed(0)}%`}
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                      fontSize: 12,
                    }}
                    formatter={(value: number, name: string) =>
                      name === "Booking Rate %"
                        ? [`${value.toFixed(1)}%`, name]
                        : [formatNumber(value), name]
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="recalled"
                    name="Recalled"
                    stroke="#6366f1"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="booked"
                    name="Booked"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="bookingRate"
                    name="Booking Rate %"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray="4 2"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* ── Section D: Clinic / Provider Breakdown ── */}
        <section>
          <h2 className="mb-3 text-sm font-semibold text-ph-slate">
            Breakdown by Recall Type
          </h2>
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Recall Type
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Recalled
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Booked
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Booking %
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Completed
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Show %
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Revenue
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr
                        key={i}
                        className="border-b border-slate-100 animate-pulse"
                      >
                        {Array.from({ length: 7 }).map((__, j) => (
                          <td key={j} className="px-4 py-3">
                            <div className="h-3 rounded bg-slate-200" />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : data?.byClinic && data.byClinic.length > 0 ? (
                    data.byClinic.map((row) => (
                      <tr
                        key={row.recallType}
                        className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                      >
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {row.recallType}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700">
                          {formatNumber(row.recalled)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700">
                          {formatNumber(row.booked)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={cn(
                              "inline-block rounded-full px-2 py-0.5 text-xs font-medium",
                              row.bookingPct >= 50
                                ? "bg-green-100 text-green-700"
                                : row.bookingPct >= 25
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-red-100 text-red-700"
                            )}
                          >
                            {row.bookingPct.toFixed(1)}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700">
                          {formatNumber(row.completed)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={cn(
                              "inline-block rounded-full px-2 py-0.5 text-xs font-medium",
                              row.showPct >= 70
                                ? "bg-green-100 text-green-700"
                                : row.showPct >= 40
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-red-100 text-red-700"
                            )}
                          >
                            {row.showPct.toFixed(1)}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-800">
                          {formatCurrency(row.revenue)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-sm text-slate-400"
                      >
                        No data for selected period
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

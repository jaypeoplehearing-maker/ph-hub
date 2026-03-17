"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  TooltipProps,
} from "recharts";
import TopBar from "@/components/layout/TopBar";
import { formatCurrency, formatNumber } from "@/lib/utils/dateHelpers";
import { cn } from "@/lib/utils/cn";

type ManufacturerUnit = { name: string; value: number; pct: number };
type ModelUnit = { name: string; units: number; revenue: number; asp: number };
type TechLevelUnit = { name: string; value: number };
type HearingAidsKpis = {
  netUnits: number;
  returnRate: number;
  monthlyUnits: number;
  asp: number;
  grossUnits: number;
};

type HearingAidsResponse = {
  unitsByManufacturer: ManufacturerUnit[];
  unitsByModel: ModelUnit[];
  unitsByTechLevel: TechLevelUnit[];
  kpis: HearingAidsKpis;
};

const PIE_COLORS = [
  "#1e40af", "#0d9488", "#334155", "#6366f1", "#f59e0b",
  "#ef4444", "#10b981", "#8b5cf6", "#f97316", "#06b6d4",
];

function KpiCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 mb-1">{label}</p>
      <p className="text-2xl font-bold text-ph-slate">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

function PieChartCard({
  title,
  data,
}: {
  title: string;
  data: Array<{ name: string; value: number }>;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-ph-slate mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            outerRadius={80}
            innerRadius={40}
            dataKey="value"
            paddingAngle={2}
          >
            {data.map((_, i) => (
              <Cell
                key={i}
                fill={PIE_COLORS[i % PIE_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number, name: string) => [formatNumber(value), name]}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 11 }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

function ModelTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload as ModelUnit;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg text-xs">
      <p className="font-semibold text-slate-700 mb-1 max-w-[200px] truncate">{d.name}</p>
      <div className="space-y-0.5 text-slate-600">
        <div>Units: {formatNumber(d.units)}</div>
        <div>Revenue: {formatCurrency(d.revenue)}</div>
        <div>ASP: {formatCurrency(d.asp)}</div>
      </div>
    </div>
  );
}

function ModelBarChart({ data }: { data: ModelUnit[] }) {
  const top15 = data.slice(0, 15);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-ph-slate mb-4">Top Models by Units</h3>
      <ResponsiveContainer width="100%" height={380}>
        <BarChart
          data={top15}
          layout="vertical"
          margin={{ top: 0, right: 60, left: 0, bottom: 0 }}
          barSize={14}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={150}
            tick={{ fontSize: 11, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: string) => (v.length > 22 ? v.substring(0, 22) + "…" : v)}
          />
          <Tooltip content={<ModelTooltip />} cursor={{ fill: "#f1f5f9" }} />
          <Bar dataKey="units" fill="#1e40af" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const MANUFACTURER_OPTIONS = [
  "Phonak", "Starkey", "Oticon", "Signia", "ReSound",
  "Widex", "Unitron", "Bernafon", "Hansaton",
];
const TECH_LEVEL_OPTIONS = [
  "Premium", "Advanced", "Essential", "Basic", "Economy", "Unclassified",
];
const PERIOD_PRESETS = [
  { label: "YTD", value: "ytd" },
  { label: "Last 12 Mo", value: "last12" },
  { label: "Last 6 Mo", value: "last6" },
  { label: "MTD", value: "mtd" },
];

export default function HearingAidsPage() {
  const searchParams = useSearchParams();
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;

  const [data, setData] = useState<HearingAidsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [manufacturer, setManufacturer] = useState<string>("");
  const [techLevel, setTechLevel] = useState<string>("");
  const [period, setPeriod] = useState<string>("ytd");
  const [aspRange, setAspRange] = useState<[number, number]>([0, 10000]);

  function getPeriodDates(preset: string): { periodStart?: string; periodEnd?: string } {
    const now = new Date();
    const end = now.toISOString().split("T")[0];
    switch (preset) {
      case "ytd": {
        const start = `${now.getFullYear()}-01-01`;
        return { periodStart: start, periodEnd: end };
      }
      case "last12": {
        const d = new Date(now);
        d.setFullYear(d.getFullYear() - 1);
        return { periodStart: d.toISOString().split("T")[0], periodEnd: end };
      }
      case "last6": {
        const d = new Date(now);
        d.setMonth(d.getMonth() - 6);
        return { periodStart: d.toISOString().split("T")[0], periodEnd: end };
      }
      case "mtd": {
        const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
        return { periodStart: start, periodEnd: end };
      }
      default:
        return {};
    }
  }

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (location) params.set("location", location);
      if (provider) params.set("provider", provider);
      if (manufacturer) params.set("manufacturer", manufacturer);
      if (techLevel) params.set("techLevel", techLevel);
      if (aspRange[0] > 0) params.set("aspMin", String(aspRange[0]));
      if (aspRange[1] < 10000) params.set("aspMax", String(aspRange[1]));

      const dates = getPeriodDates(period);
      if (dates.periodStart) params.set("periodStart", dates.periodStart);
      if (dates.periodEnd) params.set("periodEnd", dates.periodEnd);

      const res = await fetch(`/api/dashboard/hearing-aids?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load data");
      const json = (await res.json()) as HearingAidsResponse;
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [location, provider, manufacturer, techLevel, period, aspRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const selectClass =
    "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-ph-blue focus:outline-none focus:ring-1 focus:ring-ph-blue";

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Hearing Aids" />
      <div className="flex-1 flex overflow-hidden">
        {/* Left filter panel */}
        <aside className="w-56 shrink-0 border-r border-slate-200 bg-white p-4 overflow-y-auto">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">Filters</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Manufacturer</label>
              <select
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                className={selectClass}
              >
                <option value="">All</option>
                {MANUFACTURER_OPTIONS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Tech Level</label>
              <select
                value={techLevel}
                onChange={(e) => setTechLevel(e.target.value)}
                className={selectClass}
              >
                <option value="">All</option>
                {TECH_LEVEL_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Period</label>
              <div className="space-y-1">
                {PERIOD_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => setPeriod(p.value)}
                    className={cn(
                      "w-full rounded-md px-3 py-1.5 text-left text-sm font-medium transition-colors",
                      period === p.value
                        ? "bg-ph-blue text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                ASP Range: {formatCurrency(aspRange[0])} – {formatCurrency(aspRange[1])}
              </label>
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-slate-400 mb-0.5">Min</p>
                  <input
                    type="range"
                    min={0}
                    max={10000}
                    step={100}
                    value={aspRange[0]}
                    onChange={(e) =>
                      setAspRange([Math.min(Number(e.target.value), aspRange[1] - 100), aspRange[1]])
                    }
                    className="w-full accent-ph-blue"
                  />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-0.5">Max</p>
                  <input
                    type="range"
                    min={0}
                    max={10000}
                    step={100}
                    value={aspRange[1]}
                    onChange={(e) =>
                      setAspRange([aspRange[0], Math.max(Number(e.target.value), aspRange[0] + 100)])
                    }
                    className="w-full accent-ph-blue"
                  />
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
              <button onClick={fetchData} className="ml-3 underline">Retry</button>
            </div>
          )}

          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-slate-200 bg-white p-5 animate-pulse">
                  <div className="h-3 w-20 rounded bg-slate-200 mb-2" />
                  <div className="h-7 w-24 rounded bg-slate-200" />
                </div>
              ))
            ) : data ? (
              <>
                <KpiCard label="Net Units" value={formatNumber(data.kpis.netUnits)} sub={`Gross: ${formatNumber(data.kpis.grossUnits)}`} />
                <KpiCard label="Return Rate" value={`${data.kpis.returnRate.toFixed(1)}%`} sub="Units returned / gross" />
                <KpiCard label="Monthly Units" value={formatNumber(data.kpis.monthlyUnits)} sub="Prior month" />
                <KpiCard label="ASP" value={formatCurrency(data.kpis.asp)} sub="Net revenue / net units" />
              </>
            ) : null}
          </div>

          {/* Pie charts row */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {loading ? (
              <>
                <div className="rounded-xl border border-slate-200 bg-white p-5 animate-pulse h-64" />
                <div className="rounded-xl border border-slate-200 bg-white p-5 animate-pulse h-64" />
              </>
            ) : data ? (
              <>
                <PieChartCard
                  title="Units by Manufacturer"
                  data={data.unitsByManufacturer.map((m) => ({ name: m.name, value: m.value }))}
                />
                <PieChartCard
                  title="Units by Tech Level"
                  data={data.unitsByTechLevel}
                />
              </>
            ) : null}
          </div>

          {/* Model bar chart */}
          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5 animate-pulse h-96" />
          ) : data ? (
            <ModelBarChart data={data.unitsByModel} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

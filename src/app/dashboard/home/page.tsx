"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import TopBar from "@/components/layout/TopBar";
import KpiCard from "@/components/dashboard/home/KpiCard";
import RevenueBarChart from "@/components/dashboard/home/RevenueBarChart";
import ForecastLineChart from "@/components/dashboard/home/ForecastLineChart";
import TrendGauge from "@/components/dashboard/home/TrendGauge";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils/dateHelpers";
import { cn } from "@/lib/utils/cn";

type PeriodRevenue = { ha: number; nonHa: number; total: number; units: number };
type KpiResult = { current: PeriodRevenue; prior: PeriodRevenue; pctChange: number };

type HomeKpisResponse = {
  yesterday: KpiResult;
  thisWeek: KpiResult;
  mtd: KpiResult;
  qtd: KpiResult;
  ytd: KpiResult;
  last6Months: Array<{ month: string; current: number; prior: number }>;
  ninetyDayTrend: { revenue: KpiResult; units: KpiResult };
  dataThrough: string | null;
};

type MetricKey = "total" | "ha" | "nonHa" | "units";
type ContextKey = "samePeriodLY" | "goal";
type CalcKey = "total" | "perDay";

const METRIC_OPTIONS: { key: MetricKey; label: string }[] = [
  { key: "total", label: "Revenue" },
  { key: "ha", label: "HA Rev" },
  { key: "nonHa", label: "Non-HA Rev" },
  { key: "units", label: "Units" },
];

const CONTEXT_OPTIONS: { key: ContextKey; label: string }[] = [
  { key: "samePeriodLY", label: "Same Period LY" },
  { key: "goal", label: "Goal" },
];

const CALC_OPTIONS: { key: CalcKey; label: string }[] = [
  { key: "total", label: "Total" },
  { key: "perDay", label: "Per Day" },
];

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
      <div className="h-3 w-20 rounded bg-slate-200 mb-2" />
      <div className="h-7 w-32 rounded bg-slate-200 mb-3" />
      <div className="h-5 w-16 rounded bg-slate-200" />
    </div>
  );
}

function SkeletonChart() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
      <div className="h-4 w-48 rounded bg-slate-200 mb-4" />
      <div className="h-64 w-full rounded bg-slate-100" />
    </div>
  );
}

function OptionButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
        active
          ? "bg-ph-blue text-white"
          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
      )}
    >
      {children}
    </button>
  );
}

export default function HomePage() {
  const searchParams = useSearchParams();
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;

  const [data, setData] = useState<HomeKpisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [metric, setMetric] = useState<MetricKey>("total");
  const [context] = useState<ContextKey>("samePeriodLY");
  const [calc] = useState<CalcKey>("total");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (location) params.set("location", location);
      if (provider) params.set("provider", provider);
      const res = await fetch(`/api/dashboard/home?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load data");
      const json = (await res.json()) as HomeKpisResponse;
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [location, provider]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function getMetricValue(period: PeriodRevenue): number {
    return period[metric];
  }

  function formatMetricValue(n: number): string {
    if (metric === "units") return formatNumber(n);
    return formatCurrency(n);
  }

  function getPriorLabel(): string {
    return context === "samePeriodLY" ? "Same Period LY" : "Goal";
  }

  function buildKpiCard(
    label: string,
    result: KpiResult,
    period: string
  ) {
    const cur = getMetricValue(result.current);
    const prior = getMetricValue(result.prior);
    return {
      label,
      value: formatMetricValue(cur),
      prior: formatMetricValue(prior),
      pctChange: result.pctChange,
      period,
    };
  }

  // Build forecast line chart data from last6Months
  const actualData =
    data?.last6Months.map((m) => ({ date: m.month, value: m.current })) ?? [];
  const priorYearData =
    data?.last6Months.map((m) => ({ date: m.month, value: m.prior })) ?? [];

  // Simple linear projection for current month based on days elapsed
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysElapsed = today.getDate();
  const lastMonthActual = data?.last6Months[data.last6Months.length - 1]?.current ?? 0;
  const projected = daysElapsed > 0
    ? Math.round((lastMonthActual / daysElapsed) * daysInMonth)
    : lastMonthActual;

  const projectedData = actualData.length > 0
    ? [
        { date: actualData[actualData.length - 1].date, value: actualData[actualData.length - 1].value },
        { date: "Proj.", value: projected },
      ]
    : [];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Home" />

      <div className="flex-1 p-6 space-y-6 overflow-y-auto">
        {/* Selectors */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1">
            <span className="text-xs text-slate-500 mr-1 font-medium">Metric:</span>
            {METRIC_OPTIONS.map((o) => (
              <OptionButton
                key={o.key}
                active={metric === o.key}
                onClick={() => setMetric(o.key)}
              >
                {o.label}
              </OptionButton>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <span className="text-xs text-slate-500 mr-1 font-medium">Context:</span>
            {CONTEXT_OPTIONS.map((o) => (
              <OptionButton
                key={o.key}
                active={context === o.key}
                onClick={() => {}}
              >
                {o.label}
              </OptionButton>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <span className="text-xs text-slate-500 mr-1 font-medium">Calc:</span>
            {CALC_OPTIONS.map((o) => (
              <OptionButton
                key={o.key}
                active={calc === o.key}
                onClick={() => {}}
              >
                {o.label}
              </OptionButton>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            <button
              onClick={fetchData}
              className="ml-3 underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
            : data && (
                <>
                  <KpiCard {...buildKpiCard("Yesterday", data.yesterday, getPriorLabel())} period={getPriorLabel()} />
                  <KpiCard {...buildKpiCard("This Week", data.thisWeek, getPriorLabel())} period={getPriorLabel()} />
                  <KpiCard {...buildKpiCard("MTD", data.mtd, getPriorLabel())} period={getPriorLabel()} />
                  <KpiCard {...buildKpiCard("QTD", data.qtd, getPriorLabel())} period={getPriorLabel()} />
                  <KpiCard {...buildKpiCard("YTD", data.ytd, getPriorLabel())} period={getPriorLabel()} />
                </>
              )}
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {loading ? (
            <>
              <SkeletonChart />
              <SkeletonChart />
            </>
          ) : data ? (
            <>
              <RevenueBarChart data={data.last6Months} />
              <ForecastLineChart
                actual={actualData}
                projected={projectedData}
                priorYear={priorYearData}
              />
            </>
          ) : null}
        </div>

        {/* 90-day Trend Gauges */}
        <div>
          <h2 className="text-sm font-semibold text-ph-slate mb-3">90-Day Trend</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
            ) : data ? (
              <>
                <TrendGauge
                  label="Revenue"
                  value={formatCurrency(data.ninetyDayTrend.revenue.current.total)}
                  pctChange={data.ninetyDayTrend.revenue.pctChange}
                  period="vs Prior 90 Days"
                />
                <TrendGauge
                  label="Units"
                  value={formatNumber(data.ninetyDayTrend.units.current.units)}
                  pctChange={data.ninetyDayTrend.units.pctChange}
                  period="vs Prior 90 Days"
                />
                <TrendGauge
                  label="Opportunities"
                  value="—"
                  pctChange={0}
                  period="vs Prior 90 Days"
                />
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import * as Tabs from "@radix-ui/react-tabs";
import TopBar from "@/components/layout/TopBar";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils/dateHelpers";
import { cn } from "@/lib/utils/cn";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

type KpiRow = {
  metric: string;
  actual: number;
  goal: number | null;
  vsLY: number | null;
  vsGoal: number | null;
  unit: "currency" | "number" | "percent";
};

type FlashData = { tab: "flash"; rows: KpiRow[] };
type SalesData = {
  tab: "sales";
  byLocation: { location: string; revenue: number; units: number }[];
  byProvider: { provider: string; revenue: number; units: number }[];
  byMonth: { month: string; revenue: number; units: number }[];
};
type FunnelData = {
  tab: "funnel";
  opportunities: number;
  conversions: number;
  openOpps: number;
  missedOpps: number;
  conversionRate: number;
  priorYearConversionRate: number;
};
type EffectivenessData = {
  tab: "effectiveness";
  revPerHour: number;
  binauralRate: number;
  returnRate: number;
  priorRevPerHour: number;
  priorBinauralRate: number;
  priorReturnRate: number;
};
type ManagedCareData = { tab: "managed_care"; rows: KpiRow[] };
type PatientFlowData = {
  tab: "patient_flow";
  newPatients: number;
  existingPatients: number;
  totalAppointments: number;
  utilization: { location: string; scheduled: number; capacity: number; rate: number }[];
};

type KpiData = FlashData | SalesData | FunnelData | EffectivenessData | ManagedCareData | PatientFlowData;

type TabKey = "flash" | "sales" | "funnel" | "effectiveness" | "managed_care" | "patient_flow";

const TABS: { key: TabKey; label: string }[] = [
  { key: "flash", label: "Flash" },
  { key: "sales", label: "Sales" },
  { key: "funnel", label: "Funnel" },
  { key: "effectiveness", label: "Effectiveness" },
  { key: "managed_care", label: "Managed Care" },
  { key: "patient_flow", label: "Patient Flow" },
];

function formatValue(value: number, unit: "currency" | "number" | "percent"): string {
  if (unit === "currency") return formatCurrency(value);
  if (unit === "percent") return `${value.toFixed(1)}%`;
  return formatNumber(value);
}

function DeltaBadge({ value }: { value: number | null }) {
  if (value === null) return <span className="text-slate-400">—</span>;
  const isPos = value > 0;
  const isNeg = value < 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold",
        isPos && "bg-green-100 text-green-700",
        isNeg && "bg-red-100 text-red-700",
        !isPos && !isNeg && "bg-slate-100 text-slate-600"
      )}
    >
      {isPos && <ArrowUpRight className="h-3 w-3" />}
      {isNeg && <ArrowDownRight className="h-3 w-3" />}
      {!isPos && !isNeg && <Minus className="h-3 w-3" />}
      {formatPercent(value)}
    </span>
  );
}

function KpiTable({ rows }: { rows: KpiRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left">
            <th className="pb-3 pr-4 font-semibold text-slate-500 text-xs uppercase tracking-wide">Metric</th>
            <th className="pb-3 pr-4 font-semibold text-slate-500 text-xs uppercase tracking-wide text-right">Actual</th>
            <th className="pb-3 pr-4 font-semibold text-slate-500 text-xs uppercase tracking-wide text-right">Goal</th>
            <th className="pb-3 pr-4 font-semibold text-slate-500 text-xs uppercase tracking-wide text-right">vs LY</th>
            <th className="pb-3 font-semibold text-slate-500 text-xs uppercase tracking-wide text-right">vs Goal</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-slate-100 last:border-0">
              <td className="py-3 pr-4 font-medium text-slate-700">{row.metric}</td>
              <td className="py-3 pr-4 text-right font-semibold text-ph-slate">
                {formatValue(row.actual, row.unit)}
              </td>
              <td className="py-3 pr-4 text-right text-slate-500">
                {row.goal !== null ? formatValue(row.goal, row.unit) : "—"}
              </td>
              <td className="py-3 pr-4 text-right">
                <DeltaBadge value={row.vsLY} />
              </td>
              <td className="py-3 text-right">
                <DeltaBadge value={row.vsGoal} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FlashTab({ data }: { data: FlashData }) {
  return <KpiTable rows={data.rows} />;
}

function SalesTab({ data }: { data: SalesData }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-ph-slate mb-3">By Location</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left">
              <th className="pb-2 pr-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Location</th>
              <th className="pb-2 pr-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Revenue</th>
              <th className="pb-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Units</th>
            </tr>
          </thead>
          <tbody>
            {data.byLocation.map((r, i) => (
              <tr key={i} className="border-b border-slate-100 last:border-0">
                <td className="py-2.5 pr-4 font-medium text-slate-700">{r.location}</td>
                <td className="py-2.5 pr-4 text-right text-slate-600">{formatCurrency(r.revenue)}</td>
                <td className="py-2.5 text-right text-slate-600">{formatNumber(r.units)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <h3 className="text-sm font-semibold text-ph-slate mb-3">By Provider</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left">
              <th className="pb-2 pr-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Provider</th>
              <th className="pb-2 pr-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Revenue</th>
              <th className="pb-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Units</th>
            </tr>
          </thead>
          <tbody>
            {data.byProvider.map((r, i) => (
              <tr key={i} className="border-b border-slate-100 last:border-0">
                <td className="py-2.5 pr-4 font-medium text-slate-700">{r.provider}</td>
                <td className="py-2.5 pr-4 text-right text-slate-600">{formatCurrency(r.revenue)}</td>
                <td className="py-2.5 text-right text-slate-600">{formatNumber(r.units)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <h3 className="text-sm font-semibold text-ph-slate mb-3">By Month</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left">
              <th className="pb-2 pr-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Month</th>
              <th className="pb-2 pr-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Revenue</th>
              <th className="pb-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Units</th>
            </tr>
          </thead>
          <tbody>
            {data.byMonth.map((r, i) => (
              <tr key={i} className="border-b border-slate-100 last:border-0">
                <td className="py-2.5 pr-4 font-medium text-slate-700">{r.month}</td>
                <td className="py-2.5 pr-4 text-right text-slate-600">{formatCurrency(r.revenue)}</td>
                <td className="py-2.5 text-right text-slate-600">{formatNumber(r.units)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FunnelTab({ data }: { data: FunnelData }) {
  const rows: KpiRow[] = [
    { metric: "Opportunities", actual: data.opportunities, goal: null, vsLY: null, vsGoal: null, unit: "number" },
    { metric: "Conversions", actual: data.conversions, goal: null, vsLY: null, vsGoal: null, unit: "number" },
    { metric: "Open Opportunities", actual: data.openOpps, goal: null, vsLY: null, vsGoal: null, unit: "number" },
    { metric: "Missed Opportunities", actual: data.missedOpps, goal: null, vsLY: null, vsGoal: null, unit: "number" },
    {
      metric: "Conversion Rate",
      actual: data.conversionRate,
      goal: null,
      vsLY: data.priorYearConversionRate > 0
        ? ((data.conversionRate - data.priorYearConversionRate) / data.priorYearConversionRate) * 100
        : null,
      vsGoal: null,
      unit: "percent",
    },
  ];
  return <KpiTable rows={rows} />;
}

function EffectivenessTab({ data }: { data: EffectivenessData }) {
  function vsLY(cur: number, prior: number): number | null {
    if (prior === 0) return null;
    return ((cur - prior) / prior) * 100;
  }

  const rows: KpiRow[] = [
    {
      metric: "Revenue / Hour",
      actual: data.revPerHour,
      goal: null,
      vsLY: vsLY(data.revPerHour, data.priorRevPerHour),
      vsGoal: null,
      unit: "currency",
    },
    {
      metric: "Binaural Rate",
      actual: data.binauralRate,
      goal: null,
      vsLY: vsLY(data.binauralRate, data.priorBinauralRate),
      vsGoal: null,
      unit: "percent",
    },
    {
      metric: "Return Rate",
      actual: data.returnRate,
      goal: null,
      vsLY: vsLY(data.returnRate, data.priorReturnRate),
      vsGoal: null,
      unit: "percent",
    },
  ];
  return <KpiTable rows={rows} />;
}

function ManagedCareTab({ data }: { data: ManagedCareData }) {
  return <KpiTable rows={data.rows} />;
}

function PatientFlowTab({ data }: { data: PatientFlowData }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="New Patients" value={formatNumber(data.newPatients)} />
        <StatCard label="Existing Patients" value={formatNumber(data.existingPatients)} />
        <StatCard label="Total Appointments" value={formatNumber(data.totalAppointments)} />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-ph-slate mb-3">Utilization by Location</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left">
              <th className="pb-2 pr-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Location</th>
              <th className="pb-2 pr-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Scheduled</th>
              <th className="pb-2 pr-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Capacity</th>
              <th className="pb-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Utilization</th>
            </tr>
          </thead>
          <tbody>
            {data.utilization.map((r, i) => (
              <tr key={i} className="border-b border-slate-100 last:border-0">
                <td className="py-2.5 pr-4 font-medium text-slate-700">{r.location}</td>
                <td className="py-2.5 pr-4 text-right text-slate-600">{formatNumber(r.scheduled)}</td>
                <td className="py-2.5 pr-4 text-right text-slate-600">{formatNumber(r.capacity)}</td>
                <td className="py-2.5 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <div className="w-20 bg-slate-100 rounded-full h-1.5">
                      <div
                        className="h-1.5 rounded-full bg-ph-blue"
                        style={{ width: `${Math.min(100, r.rate)}%` }}
                      />
                    </div>
                    <span className="text-slate-600 text-xs">{r.rate.toFixed(1)}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className="text-lg font-bold text-ph-slate">{value}</p>
    </div>
  );
}

function SkeletonTable() {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex gap-4">
          <div className="h-4 w-48 rounded bg-slate-200" />
          <div className="h-4 w-24 rounded bg-slate-200 ml-auto" />
          <div className="h-4 w-16 rounded bg-slate-200" />
          <div className="h-4 w-16 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

export default function KpiCenterPage() {
  const searchParams = useSearchParams();
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;

  const [activeTab, setActiveTab] = useState<TabKey>("flash");
  const [tabData, setTabData] = useState<Map<TabKey, KpiData>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTab = useCallback(
    async (tab: TabKey) => {
      if (tabData.has(tab)) return;
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ tab });
        if (location) params.set("location", location);
        if (provider) params.set("provider", provider);
        const res = await fetch(`/api/dashboard/kpi?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to load tab data");
        const json = (await res.json()) as KpiData;
        setTabData((prev) => new Map(prev).set(tab, json));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    },
    [tabData, location, provider]
  );

  useEffect(() => {
    fetchTab(activeTab);
  }, [activeTab, fetchTab]);

  // Reset cached data when filters change
  useEffect(() => {
    setTabData(new Map());
  }, [location, provider]);

  function renderTabContent(tab: TabKey) {
    const data = tabData.get(tab);
    if (loading && !data) return <SkeletonTable />;
    if (!data) return null;

    switch (data.tab) {
      case "flash":
        return <FlashTab data={data} />;
      case "sales":
        return <SalesTab data={data} />;
      case "funnel":
        return <FunnelTab data={data} />;
      case "effectiveness":
        return <EffectivenessTab data={data} />;
      case "managed_care":
        return <ManagedCareTab data={data} />;
      case "patient_flow":
        return <PatientFlowTab data={data} />;
    }
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="KPI Center" />
      <div className="flex-1 p-6 overflow-y-auto">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <Tabs.Root
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as TabKey)}
        >
          <Tabs.List className="flex gap-1 border-b border-slate-200 mb-6">
            {TABS.map((tab) => (
              <Tabs.Trigger
                key={tab.key}
                value={tab.key}
                className={cn(
                  "px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px",
                  activeTab === tab.key
                    ? "border-ph-blue text-ph-blue"
                    : "border-transparent text-slate-500 hover:text-slate-700"
                )}
              >
                {tab.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          {TABS.map((tab) => (
            <Tabs.Content key={tab.key} value={tab.key}>
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                {renderTabContent(tab.key)}
              </div>
            </Tabs.Content>
          ))}
        </Tabs.Root>
      </div>
    </div>
  );
}

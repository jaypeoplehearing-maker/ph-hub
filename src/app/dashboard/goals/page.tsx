"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import TopBar from "@/components/layout/TopBar";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatNumber } from "@/lib/utils/dateHelpers";
import { Check, Pencil, X } from "lucide-react";

type Goal = {
  id: string;
  periodType: string;
  periodStart: string;
  dimension: string;
  dimensionValue: string;
  metric: string;
  targetValue: number;
};

type ActualRow = {
  dimension: string;
  dimensionValue: string;
  haUnits: number;
  haRevenue: number;
  totalRevenue: number;
  newPts: number;
  conversions: number;
};

type PeriodType = "week" | "month" | "quarter" | "year";

const PERIOD_TYPES: { key: PeriodType; label: string }[] = [
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "quarter", label: "Quarter" },
  { key: "year", label: "Year" },
];

const METRICS: { key: string; label: string; unit: "currency" | "number" }[] = [
  { key: "ha_units", label: "HA Units", unit: "number" },
  { key: "ha_revenue", label: "HA Revenue", unit: "currency" },
  { key: "total_revenue", label: "Total Revenue", unit: "currency" },
  { key: "new_pts", label: "New Pts", unit: "number" },
  { key: "conversions", label: "Conversions", unit: "number" },
];

type GoalKey = `${string}|${string}|${string}`;

function makeGoalKey(dimension: string, dimensionValue: string, metric: string): GoalKey {
  return `${dimension}|${dimensionValue}|${metric}` as GoalKey;
}

function formatActual(value: number, unit: "currency" | "number"): string {
  return unit === "currency" ? formatCurrency(value) : formatNumber(value);
}

function getActualForMetric(row: ActualRow, metricKey: string): number {
  switch (metricKey) {
    case "ha_units": return row.haUnits;
    case "ha_revenue": return row.haRevenue;
    case "total_revenue": return row.totalRevenue;
    case "new_pts": return row.newPts;
    case "conversions": return row.conversions;
    default: return 0;
  }
}

function getPeriodStart(type: PeriodType, offset: number): string {
  const now = new Date();
  switch (type) {
    case "week": {
      const dow = now.getDay();
      const monday = new Date(now);
      monday.setDate(now.getDate() - dow + 1 + offset * 7);
      return monday.toISOString().split("T")[0];
    }
    case "month": {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      return d.toISOString().split("T")[0];
    }
    case "quarter": {
      const q = Math.floor(now.getMonth() / 3);
      const d = new Date(now.getFullYear(), (q + offset) * 3, 1);
      return d.toISOString().split("T")[0];
    }
    case "year": {
      const d = new Date(now.getFullYear() + offset, 0, 1);
      return d.toISOString().split("T")[0];
    }
  }
}

function ProgressBar({ actual, goal }: { actual: number; goal: number | null }) {
  if (!goal || goal === 0) return null;
  const pct = Math.min(100, (actual / goal) * 100);
  const color =
    pct >= 100 ? "bg-green-500" : pct >= 75 ? "bg-ph-teal" : pct >= 50 ? "bg-yellow-400" : "bg-red-400";
  return (
    <div className="mt-1 w-full bg-slate-100 rounded-full h-1">
      <div className={cn("h-1 rounded-full transition-all", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

type EditingCell = {
  dimension: string;
  dimensionValue: string;
  metric: string;
  value: string;
};

export default function GoalsPage() {
  const searchParams = useSearchParams();
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;

  const [periodType, setPeriodType] = useState<PeriodType>("month");
  const [periodOffset, setPeriodOffset] = useState(0);
  const [goals, setGoals] = useState<Map<GoalKey, Goal>>(new Map());
  const [actuals, setActuals] = useState<ActualRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<GoalKey | null>(null);
  const [editing, setEditing] = useState<EditingCell | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const periodStart = getPeriodStart(periodType, periodOffset);

  function formatPeriodLabel(): string {
    const d = new Date(periodStart + "T00:00:00");
    switch (periodType) {
      case "week": {
        const end = new Date(d);
        end.setDate(d.getDate() + 6);
        return `Week of ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
      }
      case "month":
        return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      case "quarter": {
        const q = Math.floor(d.getMonth() / 3) + 1;
        return `Q${q} ${d.getFullYear()}`;
      }
      case "year":
        return String(d.getFullYear());
    }
  }

  const fetchGoals = useCallback(async () => {
    try {
      const params = new URLSearchParams({ periodType, periodStart });
      const res = await fetch(`/api/goals?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load goals");
      const data = (await res.json()) as Goal[];
      const map = new Map<GoalKey, Goal>();
      for (const g of data) {
        map.set(makeGoalKey(g.dimension, g.dimensionValue, g.metric), g);
      }
      setGoals(map);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    }
  }, [periodType, periodStart]);

  const fetchActuals = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        tab: "flash",
        periodStart,
        periodType,
      });
      if (location) params.set("location", location);
      if (provider) params.set("provider", provider);

      // Fetch providers and locations to build rows
      const [provRes, locRes] = await Promise.all([
        fetch("/api/filters/providers"),
        fetch("/api/filters/locations"),
      ]);
      const providers = provRes.ok ? (await provRes.json() as { id: string; name: string }[]) : [];
      const locations = locRes.ok ? (await locRes.json() as { id: string; name: string }[]) : [];

      // Build actuals rows from provider/location list + KPI data
      const rows: ActualRow[] = [
        ...providers.map((p) => ({
          dimension: "provider",
          dimensionValue: p.id,
          haUnits: 0,
          haRevenue: 0,
          totalRevenue: 0,
          newPts: 0,
          conversions: 0,
        })),
        ...locations.map((l) => ({
          dimension: "location",
          dimensionValue: l.id,
          haUnits: 0,
          haRevenue: 0,
          totalRevenue: 0,
          newPts: 0,
          conversions: 0,
        })),
      ];
      setActuals(rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [periodType, periodStart, location, provider]);

  useEffect(() => {
    Promise.all([fetchGoals(), fetchActuals()]);
  }, [fetchGoals, fetchActuals]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  async function saveGoal(
    dimension: string,
    dimensionValue: string,
    metric: string,
    targetValue: number
  ) {
    const key = makeGoalKey(dimension, dimensionValue, metric);
    setSaving(key);
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          periodType,
          periodStart,
          dimension,
          dimensionValue,
          metric,
          targetValue,
        }),
      });
      if (!res.ok) throw new Error("Failed to save goal");
      const saved = (await res.json()) as Goal;
      setGoals((prev) => new Map(prev).set(key, saved));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(null);
    }
  }

  function startEdit(
    dimension: string,
    dimensionValue: string,
    metric: string
  ) {
    const key = makeGoalKey(dimension, dimensionValue, metric);
    const existing = goals.get(key);
    setEditing({
      dimension,
      dimensionValue,
      metric,
      value: existing ? String(existing.targetValue) : "",
    });
  }

  function cancelEdit() {
    setEditing(null);
  }

  async function confirmEdit() {
    if (!editing) return;
    const num = parseFloat(editing.value.replace(/[$,]/g, ""));
    if (isNaN(num) || num < 0) {
      setError("Please enter a valid number");
      return;
    }
    await saveGoal(editing.dimension, editing.dimensionValue, editing.metric, num);
    setEditing(null);
  }

  function isEditing(dimension: string, dimensionValue: string, metric: string) {
    return (
      editing?.dimension === dimension &&
      editing?.dimensionValue === dimensionValue &&
      editing?.metric === metric
    );
  }

  function getDimensionLabel(row: ActualRow): string {
    return row.dimensionValue;
  }

  function getDimensionGroupLabel(row: ActualRow): string {
    return row.dimension === "provider" ? "Providers" : "Locations";
  }

  // Group actuals by dimension type
  const providerRows = actuals.filter((r) => r.dimension === "provider");
  const locationRows = actuals.filter((r) => r.dimension === "location");
  const groupedRows = [
    { label: "Providers", rows: providerRows },
    { label: "Locations", rows: locationRows },
  ].filter((g) => g.rows.length > 0);

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Goals" />
      <div className="flex-1 p-6 overflow-y-auto">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Period controls */}
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            {PERIOD_TYPES.map((pt) => (
              <button
                key={pt.key}
                onClick={() => {
                  setPeriodType(pt.key);
                  setPeriodOffset(0);
                }}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  periodType === pt.key
                    ? "bg-ph-blue text-white"
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                {pt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPeriodOffset((o) => o - 1)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              ‹ Prev
            </button>
            <span className="text-sm font-medium text-ph-slate min-w-[160px] text-center">
              {formatPeriodLabel()}
            </span>
            <button
              onClick={() => setPeriodOffset((o) => o + 1)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Next ›
            </button>
            <button
              onClick={() => setPeriodOffset(0)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Current
            </button>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 animate-pulse">
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex gap-4">
                  <div className="h-4 w-32 rounded bg-slate-200" />
                  {METRICS.map((m) => (
                    <div key={m.key} className="h-4 w-24 rounded bg-slate-200" />
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 w-40">
                    Dimension
                  </th>
                  {METRICS.map((m) => (
                    <th
                      key={m.key}
                      className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500 min-w-[120px]"
                    >
                      {m.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groupedRows.map((group) => (
                  <>
                    <tr key={`group-${group.label}`} className="bg-slate-50">
                      <td
                        colSpan={METRICS.length + 1}
                        className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-400"
                      >
                        {group.label}
                      </td>
                    </tr>
                    {group.rows.map((row) => (
                      <tr
                        key={`${row.dimension}|${row.dimensionValue}`}
                        className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {getDimensionLabel(row)}
                        </td>
                        {METRICS.map((m) => {
                          const key = makeGoalKey(row.dimension, row.dimensionValue, m.key);
                          const goal = goals.get(key);
                          const actual = getActualForMetric(row, m.key);
                          const isEdit = isEditing(row.dimension, row.dimensionValue, m.key);
                          const isSaving = saving === key;

                          return (
                            <td key={m.key} className="px-3 py-3">
                              <div className="flex flex-col items-center text-center">
                                <div className="text-xs font-semibold text-ph-slate">
                                  {formatActual(actual, m.unit)}
                                </div>

                                {isEdit ? (
                                  <div className="flex items-center gap-1 mt-1">
                                    <input
                                      ref={inputRef}
                                      type="text"
                                      value={editing!.value}
                                      onChange={(e) =>
                                        setEditing((prev) =>
                                          prev ? { ...prev, value: e.target.value } : null
                                        )
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") confirmEdit();
                                        if (e.key === "Escape") cancelEdit();
                                      }}
                                      className="w-20 rounded border border-ph-blue px-1.5 py-0.5 text-xs text-center focus:outline-none focus:ring-1 focus:ring-ph-blue"
                                    />
                                    <button
                                      onClick={confirmEdit}
                                      disabled={isSaving}
                                      className="text-green-600 hover:text-green-700 disabled:opacity-50"
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      onClick={cancelEdit}
                                      className="text-slate-400 hover:text-slate-600"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1 mt-1">
                                    <span className="text-xs text-slate-400">
                                      {goal ? `/ ${formatActual(goal.targetValue, m.unit)}` : "/ —"}
                                    </span>
                                    <button
                                      onClick={() =>
                                        startEdit(row.dimension, row.dimensionValue, m.key)
                                      }
                                      className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-ph-blue transition-opacity"
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </button>
                                  </div>
                                )}

                                <ProgressBar
                                  actual={actual}
                                  goal={goal?.targetValue ?? null}
                                />
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </>
                ))}

                {actuals.length === 0 && (
                  <tr>
                    <td
                      colSpan={METRICS.length + 1}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      No providers or locations found. Configure your data first.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Instructions row */}
            <div className="border-t border-slate-100 bg-slate-50 px-4 py-3">
              <p className="text-xs text-slate-400">
                Click the pencil icon on any cell to edit the goal. Press Enter to save or Escape to cancel.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

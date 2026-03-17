"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  TooltipProps,
} from "recharts";
import { formatCurrency } from "@/lib/utils/dateHelpers";

type DataPoint = { date: string; value: number };

type ForecastLineChartProps = {
  actual: DataPoint[];
  projected: DataPoint[];
  priorYear: DataPoint[];
};

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg text-sm">
      <p className="font-semibold text-slate-700 mb-2">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-slate-500">{entry.name}:</span>
          <span className="font-medium text-slate-700">
            {formatCurrency(entry.value as number)}
          </span>
        </div>
      ))}
    </div>
  );
}

function formatYAxis(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value}`;
}

// Merge actual, projected, and priorYear by date key
function mergeData(
  actual: DataPoint[],
  projected: DataPoint[],
  priorYear: DataPoint[]
): Array<{ date: string; actual?: number; projected?: number; priorYear?: number }> {
  const map = new Map<string, { actual?: number; projected?: number; priorYear?: number }>();

  for (const p of actual) {
    map.set(p.date, { ...map.get(p.date), actual: p.value });
  }
  for (const p of projected) {
    map.set(p.date, { ...map.get(p.date), projected: p.value });
  }
  for (const p of priorYear) {
    map.set(p.date, { ...map.get(p.date), priorYear: p.value });
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, vals]) => ({ date, ...vals }));
}

// Get the latest projected value for display
function getLatestProjected(projected: DataPoint[]): number | null {
  if (!projected.length) return null;
  return projected[projected.length - 1].value;
}

export default function ForecastLineChart({
  actual,
  projected,
  priorYear,
}: ForecastLineChartProps) {
  const merged = mergeData(actual, projected, priorYear);
  const forecastValue = getLatestProjected(projected);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <h2 className="text-sm font-semibold text-ph-slate">Monthly Revenue Forecast</h2>
        {forecastValue !== null && (
          <div className="text-right">
            <p className="text-xs text-slate-400">Projected Month End</p>
            <p className="text-lg font-bold text-ph-blue">
              {formatCurrency(forecastValue)}
            </p>
          </div>
        )}
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart
          data={merged}
          margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatYAxis}
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
          />
          <Line
            type="monotone"
            dataKey="actual"
            name="Actual"
            stroke="#1e40af"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4 }}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="projected"
            name="Projected"
            stroke="#1e40af"
            strokeWidth={2}
            strokeDasharray="6 3"
            dot={false}
            activeDot={{ r: 4 }}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="priorYear"
            name="Prior Year"
            stroke="#94a3b8"
            strokeWidth={1.5}
            dot={false}
            activeDot={{ r: 3 }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

"use client";

import {
  RadialBarChart,
  RadialBar,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils/cn";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

type TrendGaugeProps = {
  label: string;
  value: string;
  pctChange: number;
  period: string;
};

// Map pctChange to a 0-100 fill for the gauge arc.
// Clamp to [-50, +50] range then scale to 10-90 fill.
function toGaugeFill(pctChange: number): number {
  const clamped = Math.max(-50, Math.min(50, pctChange));
  return 10 + ((clamped + 50) / 100) * 80;
}

export default function TrendGauge({
  label,
  value,
  pctChange,
  period,
}: TrendGaugeProps) {
  const isPositive = pctChange > 0;
  const isNegative = pctChange < 0;
  const isNeutral = pctChange === 0;

  const fill = toGaugeFill(pctChange);
  const barColor = isPositive ? "#16a34a" : isNegative ? "#dc2626" : "#64748b";

  const gaugeData = [
    { name: "filled", value: fill, fill: barColor },
    { name: "empty", value: 100 - fill, fill: "#f1f5f9" },
  ];

  const changeDisplay = `${isPositive ? "+" : ""}${pctChange.toFixed(1)}%`;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col items-center text-center">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 mb-1">
        {label}
      </p>

      <div className="relative w-36 h-20 overflow-hidden">
        <ResponsiveContainer width="100%" height={160}>
          <RadialBarChart
            cx="50%"
            cy="100%"
            innerRadius="60%"
            outerRadius="100%"
            startAngle={180}
            endAngle={0}
            data={gaugeData}
            barSize={14}
          >
            <RadialBar dataKey="value" background={false} cornerRadius={4} />
          </RadialBarChart>
        </ResponsiveContainer>

        {/* Needle indicator line */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
          <div
            className="w-0.5 h-6 rounded-full"
            style={{ backgroundColor: barColor }}
          />
        </div>
      </div>

      <p className="text-xl font-bold text-ph-slate mt-2">{value}</p>

      <div className="mt-2 flex items-center gap-1">
        <span
          className={cn(
            "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold",
            isPositive && "bg-green-100 text-green-700",
            isNegative && "bg-red-100 text-red-700",
            isNeutral && "bg-slate-100 text-slate-600"
          )}
        >
          {isPositive && <ArrowUpRight className="h-3 w-3" />}
          {isNegative && <ArrowDownRight className="h-3 w-3" />}
          {isNeutral && <Minus className="h-3 w-3" />}
          {changeDisplay}
        </span>
      </div>

      <p className="mt-1 text-xs text-slate-400">{period}</p>
    </div>
  );
}

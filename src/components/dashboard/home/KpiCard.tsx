import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type KpiCardProps = {
  label: string;
  value: string;
  prior: string;
  pctChange: number;
  period: string;
};

export default function KpiCard({
  label,
  value,
  prior,
  pctChange,
  period,
}: KpiCardProps) {
  const isPositive = pctChange > 0;
  const isNeutral = pctChange === 0;
  const isNegative = pctChange < 0;

  const changeDisplay = `${isPositive ? "+" : ""}${pctChange.toFixed(1)}%`;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 mb-1">
        {label}
      </p>
      <p className="text-2xl font-bold text-ph-slate truncate">{value}</p>

      <div className="mt-3 flex items-center gap-2">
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
        <span className="text-xs text-slate-400">vs {period}</span>
      </div>

      <p className="mt-1 text-xs text-slate-400">Prior: {prior}</p>
    </div>
  );
}

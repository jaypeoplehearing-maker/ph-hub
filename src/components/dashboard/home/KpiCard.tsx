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
    <div className="kpi-card p-5">
      <p
        className="text-[10px] uppercase text-slate-400 mb-1"
        style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, letterSpacing: "0.06em" }}
      >
        {label}
      </p>
      <p
        className="text-2xl text-white truncate"
        style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, letterSpacing: "-0.03em" }}
      >
        {value}
      </p>

      <div className="mt-3 flex items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs",
            isPositive && "text-emerald-400 bg-emerald-400/10 border border-emerald-400/20",
            isNegative && "text-red-400 bg-red-400/10 border border-red-400/20",
            isNeutral && "text-slate-400 bg-slate-400/10 border border-slate-400/20"
          )}
          style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, letterSpacing: "-0.01em" }}
        >
          {isPositive && <ArrowUpRight className="h-3 w-3" />}
          {isNegative && <ArrowDownRight className="h-3 w-3" />}
          {isNeutral && <Minus className="h-3 w-3" />}
          {changeDisplay}
        </span>
        <span className="text-xs text-slate-500" style={{ fontFamily: "var(--font-roboto)", fontWeight: 400 }}>
          vs {period}
        </span>
      </div>

      <p className="mt-1 text-xs text-slate-500" style={{ fontFamily: "var(--font-roboto)", fontWeight: 400 }}>
        Prior: {prior}
      </p>
    </div>
  );
}

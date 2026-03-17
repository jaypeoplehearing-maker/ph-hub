"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import TopBar from "@/components/layout/TopBar";
import { cn } from "@/lib/utils/cn";
import { ChevronDown, ChevronRight, Download } from "lucide-react";

type ReferralRow = {
  clientId: string;
  branchId: string;
  referralDate: string;
  referrerName: string;
  refereeName: string;
  provider: string;
  location: string;
  called: boolean;
  calledAt: string | null;
  giftCardGiven: boolean;
  giftCardAt: string | null;
  hasConversion: boolean;
};

type ReferralKpis = {
  totalReferrals: number;
  calledPct: number;
  giftCardsGiven: number;
  giftCardsPending: number;
  conversionPct: number;
};

type ReferralTrackerData = {
  kpis: ReferralKpis;
  referrals: ReferralRow[];
};

type QuickFilter = "all" | "pendingGiftCards" | "notCalled";

function KpiSummaryCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 mb-1">
        {label}
      </p>
      <p className="text-2xl font-bold text-ph-slate">{value}</p>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
      <div className="h-3 w-24 rounded bg-slate-200 mb-2" />
      <div className="h-7 w-16 rounded bg-slate-200" />
    </div>
  );
}

function Checkbox({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "h-5 w-5 rounded border-2 flex items-center justify-center transition-colors shrink-0",
        checked
          ? "bg-ph-blue border-ph-blue text-white"
          : "bg-white border-slate-300 hover:border-ph-blue",
        disabled && "opacity-50 cursor-not-allowed"
      )}
      aria-checked={checked}
      role="checkbox"
    >
      {checked && (
        <svg
          className="h-3 w-3"
          fill="none"
          viewBox="0 0 12 12"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path d="M2 6l3 3 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

function MonthGroup({
  month,
  rows,
  defaultOpen,
  onToggleField,
  updatingKeys,
}: {
  month: string;
  rows: ReferralRow[];
  defaultOpen: boolean;
  onToggleField: (
    clientId: string,
    branchId: string,
    field: "called" | "gift_card_given",
    value: boolean
  ) => void;
  updatingKeys: Set<string>;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          {open ? (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-500" />
          )}
          <span className="text-sm font-semibold text-ph-slate">{month}</span>
          <span className="text-xs text-slate-400">({rows.length})</span>
        </div>
        <div className="flex gap-3 text-xs text-slate-500">
          <span>
            Called: {rows.filter((r) => r.called).length}/{rows.length}
          </span>
          <span>
            Gift Cards:{" "}
            {rows.filter((r) => r.giftCardGiven).length}/{rows.length}
          </span>
        </div>
      </button>

      {open && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-white">
                {[
                  "Referral Date",
                  "Referrer",
                  "Referee",
                  "Client ID",
                  "Provider",
                  "Location",
                  "Called",
                  "Gift Card",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const calledKey = `${row.clientId}-called`;
                const giftKey = `${row.clientId}-gift`;
                return (
                  <tr
                    key={row.clientId}
                    className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                      {row.referralDate
                        ? format(parseISO(row.referralDate), "MMM d, yyyy")
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">
                      {row.referrerName || "—"}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">
                      {row.refereeName || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-slate-500 font-mono text-xs">
                      {row.clientId}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                      {row.provider || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                      {row.location || "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <Checkbox
                          checked={row.called}
                          disabled={updatingKeys.has(calledKey)}
                          onChange={(val) =>
                            onToggleField(
                              row.clientId,
                              row.branchId,
                              "called",
                              val
                            )
                          }
                        />
                        {row.calledAt && (
                          <span className="text-xs text-slate-400 whitespace-nowrap">
                            {format(parseISO(row.calledAt), "MMM d")}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <Checkbox
                          checked={row.giftCardGiven}
                          disabled={updatingKeys.has(giftKey)}
                          onChange={(val) =>
                            onToggleField(
                              row.clientId,
                              row.branchId,
                              "gift_card_given",
                              val
                            )
                          }
                        />
                        {row.giftCardAt && (
                          <span className="text-xs text-slate-400 whitespace-nowrap">
                            {format(parseISO(row.giftCardAt), "MMM d")}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function exportToCsv(referrals: ReferralRow[]) {
  const headers = [
    "Referral Date",
    "Referrer",
    "Referee",
    "Client ID",
    "Provider",
    "Location",
    "Called",
    "Called At",
    "Gift Card Given",
    "Gift Card At",
    "Converted",
  ];

  const escapeCell = (v: string) => `"${v.replace(/"/g, '""')}"`;

  const rows = referrals.map((r) =>
    [
      r.referralDate ? format(parseISO(r.referralDate), "yyyy-MM-dd") : "",
      r.referrerName,
      r.refereeName,
      r.clientId,
      r.provider,
      r.location,
      r.called ? "Yes" : "No",
      r.calledAt ? format(parseISO(r.calledAt), "yyyy-MM-dd") : "",
      r.giftCardGiven ? "Yes" : "No",
      r.giftCardAt ? format(parseISO(r.giftCardAt), "yyyy-MM-dd") : "",
      r.hasConversion ? "Yes" : "No",
    ]
      .map(escapeCell)
      .join(",")
  );

  const csv = [headers.map(escapeCell).join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `referral-tracker-${format(new Date(), "yyyy-MM-dd")}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ReferralTrackerPage() {
  const searchParams = useSearchParams();
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;

  const [data, setData] = useState<ReferralTrackerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [updatingKeys, setUpdatingKeys] = useState<Set<string>>(new Set());

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (location) params.set("location", location);
      if (provider) params.set("provider", provider);
      const res = await fetch(
        `/api/dashboard/referral-tracker?${params.toString()}`
      );
      if (!res.ok) throw new Error("Failed to load data");
      const json = (await res.json()) as ReferralTrackerData;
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

  const filteredReferrals = useMemo(() => {
    if (!data) return [];
    switch (quickFilter) {
      case "pendingGiftCards":
        return data.referrals.filter((r) => !r.giftCardGiven);
      case "notCalled":
        return data.referrals.filter((r) => !r.called);
      default:
        return data.referrals;
    }
  }, [data, quickFilter]);

  const groupedByMonth = useMemo(() => {
    const map = new Map<string, ReferralRow[]>();
    for (const row of filteredReferrals) {
      const key = row.referralDate
        ? format(parseISO(row.referralDate), "MMMM yyyy")
        : "Unknown";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(row);
    }
    return map;
  }, [filteredReferrals]);

  async function handleToggleField(
    clientId: string,
    branchId: string,
    field: "called" | "gift_card_given",
    value: boolean
  ) {
    const key = `${clientId}-${field === "called" ? "called" : "gift"}`;
    setUpdatingKeys((prev) => new Set(prev).add(key));

    // Optimistic update
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        referrals: prev.referrals.map((r) => {
          if (r.clientId !== clientId) return r;
          if (field === "called") {
            return {
              ...r,
              called: value,
              calledAt: value ? new Date().toISOString() : null,
            };
          }
          return {
            ...r,
            giftCardGiven: value,
            giftCardAt: value ? new Date().toISOString() : null,
          };
        }),
      };
    });

    try {
      const res = await fetch("/api/dashboard/referral-tracker", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, branchId, field, value }),
      });
      if (!res.ok) throw new Error("Update failed");
    } catch {
      // Revert optimistic update on failure
      await fetchData();
    } finally {
      setUpdatingKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }

  const kpis = data?.kpis;

  const QUICK_FILTERS: { key: QuickFilter; label: string }[] = [
    { key: "pendingGiftCards", label: "Pending Gift Cards" },
    { key: "notCalled", label: "Not Called" },
    { key: "all", label: "All" },
  ];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Patient Referral Tracker" />

      <div className="flex-1 p-6 space-y-6 overflow-y-auto">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            <button onClick={fetchData} className="ml-3 underline hover:no-underline">
              Retry
            </button>
          </div>
        )}

        {/* KPI Summary */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
          ) : (
            <>
              <KpiSummaryCard
                label="Total Referrals"
                value={String(kpis?.totalReferrals ?? 0)}
              />
              <KpiSummaryCard
                label="Called %"
                value={`${(kpis?.calledPct ?? 0).toFixed(1)}%`}
              />
              <KpiSummaryCard
                label="Gift Cards Given"
                value={String(kpis?.giftCardsGiven ?? 0)}
              />
              <KpiSummaryCard
                label="Gift Cards Pending"
                value={String(kpis?.giftCardsPending ?? 0)}
              />
              <KpiSummaryCard
                label="Conversion %"
                value={`${(kpis?.conversionPct ?? 0).toFixed(1)}%`}
              />
            </>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {QUICK_FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setQuickFilter(f.key)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  quickFilter === f.key
                    ? "bg-ph-blue text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => exportToCsv(filteredReferrals)}
            disabled={filteredReferrals.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        {/* Grouped Table */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 bg-white p-4 animate-pulse"
              >
                <div className="h-4 w-32 rounded bg-slate-200 mb-3" />
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <div key={j} className="h-9 rounded bg-slate-100" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : groupedByMonth.size === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-400">
            No referrals found for the selected filters.
          </div>
        ) : (
          <div className="space-y-3">
            {Array.from(groupedByMonth.entries()).map(
              ([month, rows], index) => (
                <MonthGroup
                  key={month}
                  month={month}
                  rows={rows}
                  defaultOpen={index === 0}
                  onToggleField={handleToggleField}
                  updatingKeys={updatingKeys}
                />
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

type Provider = { id: string; name: string };
type Location = { id: string; name: string };

const PERIOD_OPTIONS = [
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "qtd", label: "QTD" },
  { value: "ytd", label: "YTD" },
  { value: "last_12_months", label: "Last 12 Months" },
  { value: "custom", label: "Custom" },
];

export default function GlobalFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [providers, setProviders] = useState<Provider[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [loadingLocations, setLoadingLocations] = useState(true);

  const currentProvider = searchParams.get("provider") ?? "";
  const currentLocation = searchParams.get("location") ?? "";
  const currentPeriod = searchParams.get("period") ?? "this_month";
  const customStart = searchParams.get("customStart") ?? "";
  const customEnd = searchParams.get("customEnd") ?? "";

  useEffect(() => {
    fetch("/api/filters/providers")
      .then((r) => r.json())
      .then((data: Provider[]) => setProviders(data))
      .catch(() => setProviders([]))
      .finally(() => setLoadingProviders(false));

    fetch("/api/filters/locations")
      .then((r) => r.json())
      .then((data: Location[]) => setLocations(data))
      .catch(() => setLocations([]))
      .finally(() => setLoadingLocations(false));
  }, []);

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`?${params.toString()}`, { scroll: false });
  }

  const selectClass =
    "rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm focus:border-ph-blue focus:outline-none focus:ring-1 focus:ring-ph-blue disabled:opacity-50";

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <select
        value={currentProvider}
        onChange={(e) => updateParam("provider", e.target.value)}
        disabled={loadingProviders}
        className={selectClass}
        aria-label="Filter by provider"
      >
        <option value="">All Providers</option>
        {providers.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>

      <select
        value={currentLocation}
        onChange={(e) => updateParam("location", e.target.value)}
        disabled={loadingLocations}
        className={selectClass}
        aria-label="Filter by location"
      >
        <option value="">All Locations</option>
        {locations.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>

      <select
        value={currentPeriod}
        onChange={(e) => updateParam("period", e.target.value)}
        className={selectClass}
        aria-label="Select period"
      >
        {PERIOD_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {currentPeriod === "custom" && (
        <>
          <input
            type="date"
            value={customStart}
            onChange={(e) => updateParam("customStart", e.target.value)}
            className={selectClass}
            aria-label="Custom start date"
          />
          <input
            type="date"
            value={customEnd}
            onChange={(e) => updateParam("customEnd", e.target.value)}
            className={selectClass}
            aria-label="Custom end date"
          />
        </>
      )}
    </div>
  );
}

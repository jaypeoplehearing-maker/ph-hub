"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import TopBar from "@/components/layout/TopBar";
import { cn } from "@/lib/utils/cn";
import { ChevronDown, ChevronRight, Users } from "lucide-react";

type SegmentId =
  | "olderHearingAids"
  | "testedNotTreated"
  | "createdNotBooked"
  | "noContact12Months"
  | "singleDevice"
  | "cancelledNotRebooked"
  | "recallDue"
  | "referredNeverShowed";

type Segment = {
  id: SegmentId;
  label: string;
  description: string;
  count: number;
};

type SegmentPatient = {
  clientId: string;
  patientName: string;
  lastVisit: string | null;
  location: string;
  provider: string;
  phone: string;
};

const SEGMENT_COLORS: Record<SegmentId, string> = {
  olderHearingAids: "bg-amber-50 border-amber-200 text-amber-700",
  testedNotTreated: "bg-blue-50 border-blue-200 text-blue-700",
  createdNotBooked: "bg-purple-50 border-purple-200 text-purple-700",
  noContact12Months: "bg-slate-50 border-slate-200 text-slate-600",
  singleDevice: "bg-teal-50 border-teal-200 text-teal-700",
  cancelledNotRebooked: "bg-red-50 border-red-200 text-red-700",
  recallDue: "bg-orange-50 border-orange-200 text-orange-700",
  referredNeverShowed: "bg-green-50 border-green-200 text-green-700",
};

const COUNT_COLORS: Record<SegmentId, string> = {
  olderHearingAids: "text-amber-600",
  testedNotTreated: "text-blue-600",
  createdNotBooked: "text-purple-600",
  noContact12Months: "text-slate-500",
  singleDevice: "text-teal-600",
  cancelledNotRebooked: "text-red-600",
  recallDue: "text-orange-600",
  referredNeverShowed: "text-green-600",
};

function SkeletonSegmentCard() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
      <div className="h-4 w-36 rounded bg-slate-200 mb-2" />
      <div className="h-8 w-12 rounded bg-slate-200 mb-3" />
      <div className="h-3 w-full rounded bg-slate-100 mb-1.5" />
      <div className="h-3 w-3/4 rounded bg-slate-100 mb-4" />
      <div className="h-8 w-28 rounded bg-slate-200" />
    </div>
  );
}

function PatientTable({
  patients,
  loading,
}: {
  patients: SegmentPatient[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="mt-3 space-y-2 animate-pulse">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-9 rounded bg-slate-100" />
        ))}
      </div>
    );
  }

  if (patients.length === 0) {
    return (
      <div className="mt-3 rounded-lg bg-slate-50 border border-slate-100 px-4 py-6 text-center text-sm text-slate-400">
        No patients found in this segment.
      </div>
    );
  }

  return (
    <div className="mt-3 overflow-x-auto rounded-lg border border-slate-100">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50">
            {["Patient Name", "Last Visit", "Location", "Provider", "Phone"].map((h) => (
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
          {patients.map((p) => (
            <tr
              key={p.clientId}
              className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60 transition-colors"
            >
              <td className="px-3 py-2.5 font-medium text-slate-800">
                {p.patientName || "—"}
              </td>
              <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                {p.lastVisit
                  ? format(parseISO(p.lastVisit), "MMM d, yyyy")
                  : "—"}
              </td>
              <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                {p.location || "—"}
              </td>
              <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                {p.provider || "—"}
              </td>
              <td className="px-3 py-2.5 text-slate-500 font-mono text-xs">
                {p.phone || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SegmentCard({
  segment,
  location,
  provider,
}: {
  segment: Segment;
  location?: string;
  provider?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [patients, setPatients] = useState<SegmentPatient[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [patientsError, setPatientsError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const colorClass = SEGMENT_COLORS[segment.id];
  const countColor = COUNT_COLORS[segment.id];

  async function handleViewPatients() {
    if (expanded) {
      setExpanded(false);
      return;
    }
    setExpanded(true);
    if (loaded) return;

    setPatientsLoading(true);
    setPatientsError(null);
    try {
      const params = new URLSearchParams({ segmentId: segment.id });
      if (location) params.set("location", location);
      if (provider) params.set("provider", provider);
      const res = await fetch(`/api/dashboard/segments?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load patients");
      const json = (await res.json()) as { patients: SegmentPatient[] };
      setPatients(json.patients);
      setLoaded(true);
    } catch (e) {
      setPatientsError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setPatientsLoading(false);
    }
  }

  return (
    <div
      className={cn(
        "rounded-xl border bg-white shadow-sm transition-all",
        expanded ? "border-slate-200" : "border-slate-200"
      )}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold",
                  colorClass
                )}
              >
                <Users className="h-3 w-3 mr-1" />
                Segment
              </span>
            </div>
            <h3 className="text-base font-semibold text-ph-slate leading-tight">
              {segment.label}
            </h3>
          </div>
          <div className={cn("text-3xl font-bold shrink-0 tabular-nums", countColor)}>
            {segment.count.toLocaleString()}
          </div>
        </div>

        <p className="text-sm text-slate-500 leading-relaxed mb-4">
          {segment.description}
        </p>

        <button
          onClick={handleViewPatients}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            expanded
              ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
              : "bg-ph-blue text-white hover:bg-ph-blue/90"
          )}
        >
          {expanded ? (
            <>
              <ChevronDown className="h-4 w-4" />
              Hide Patients
            </>
          ) : (
            <>
              <ChevronRight className="h-4 w-4" />
              View Patients
            </>
          )}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 px-5 pb-5">
          {patientsError ? (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {patientsError}
              <button
                onClick={() => {
                  setLoaded(false);
                  handleViewPatients();
                }}
                className="ml-2 underline hover:no-underline"
              >
                Retry
              </button>
            </div>
          ) : (
            <PatientTable patients={patients} loading={patientsLoading} />
          )}
        </div>
      )}
    </div>
  );
}

export default function SegmentsPage() {
  const searchParams = useSearchParams();
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;

  const [segments, setSegments] = useState<Segment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (location) params.set("location", location);
      if (provider) params.set("provider", provider);
      const res = await fetch(`/api/dashboard/segments?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load segment data");
      const json = (await res.json()) as { segments: Segment[] };
      setSegments(json.segments);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [location, provider]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalOpportunities = segments.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Patient Opportunity Segments" />

      <div className="flex-1 p-6 space-y-6 overflow-y-auto">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            <button onClick={fetchData} className="ml-3 underline hover:no-underline">
              Retry
            </button>
          </div>
        )}

        {/* Summary header */}
        {!loading && segments.length > 0 && (
          <div className="flex items-center gap-3">
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
              <span className="text-xs text-slate-500 font-medium mr-2">
                Total Opportunities:
              </span>
              <span className="text-sm font-bold text-ph-slate">
                {totalOpportunities.toLocaleString()}
              </span>
            </div>
            <p className="text-sm text-slate-400">
              across {segments.filter((s) => s.count > 0).length} active segments
            </p>
          </div>
        )}

        {/* Segment Cards Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-3">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => (
                <SkeletonSegmentCard key={i} />
              ))
            : segments.map((segment) => (
                <SegmentCard
                  key={segment.id}
                  segment={segment}
                  location={location}
                  provider={provider}
                />
              ))}
        </div>
      </div>
    </div>
  );
}

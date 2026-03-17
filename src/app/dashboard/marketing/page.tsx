"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  format,
  startOfWeek,
  endOfWeek,
  addWeeks,
  subWeeks,
  startOfMonth,
  endOfMonth,
} from "date-fns";
import TopBar from "@/components/layout/TopBar";
import { cn } from "@/lib/utils/cn";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// ─── Types ────────────────────────────────────────────────────────────────────

type WeeklyChannelRow = {
  channel: string;
  newLeads: number;
  goalLeads: number;
  newPatientsCreated: number;
  newPatientsScheduled: number;
  actualBookingPct: number;
  notes: string;
};

type WeeklyReferralData = {
  weekStart: string;
  weekEnd: string;
  rows: WeeklyChannelRow[];
};

type ReferralSourceRow = {
  referrerType: string;
  count: number;
  revenue: number;
};

type ReferralSourceData = {
  rows: ReferralSourceRow[];
  totalReferrals: number;
  totalRevenue: number;
  totalBooked: number;
};

type MdReferralRow = {
  physicianName: string;
  referralCount: number;
  bookedCount: number;
  unitsSold: number;
  haRevenue: number;
};

type MdReferralData = {
  totalReferrals: number;
  bookedPct: number;
  unitsSold: number;
  haRevenue: number;
  rows: MdReferralRow[];
};

type EntReferralRow = {
  physicianName: string;
  referrals: number;
  booked: number;
  units: number;
  haRevenue: number;
};

type EntData = {
  entReferrals: number;
  entAppointments: number;
  bookedPct: number;
  conversionPct: number;
  haRevenue: number;
  rows: EntReferralRow[];
};

type Tab = "weekly" | "referral_sources" | "md_referrals" | "ent";

// ─── Small components ─────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 mb-1">{label}</p>
      <p className="text-2xl font-bold text-ph-slate">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

function formatCurrency(val: number): string {
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(val);
}

// ─── Tab A: Weekly Referral Report ────────────────────────────────────────────

function WeeklyTab() {
  const [weekDate, setWeekDate] = useState<Date>(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [data, setData] = useState<WeeklyReferralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Local editable state for new leads and goal leads
  const [editLeads, setEditLeads] = useState<Record<string, string>>({});
  const [editGoals, setEditGoals] = useState<Record<string, string>>({});
  const saveTimeouts = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const fetchData = useCallback(async (date: Date) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/dashboard/marketing?tab=weekly&weekStart=${format(date, "yyyy-MM-dd")}`
      );
      if (!res.ok) throw new Error("Failed to fetch");
      const json = (await res.json()) as WeeklyReferralData;
      setData(json);

      // Initialise editable cells
      const leads: Record<string, string> = {};
      const goals: Record<string, string> = {};
      for (const row of json.rows) {
        leads[row.channel] = String(row.newLeads);
        goals[row.channel] = String(row.goalLeads);
      }
      setEditLeads(leads);
      setEditGoals(goals);
    } catch {
      setError("Failed to load weekly data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData(weekDate);
  }, [weekDate, fetchData]);

  async function saveEntry(channel: string, newLeads: number, goalLeads: number) {
    if (!data) return;
    try {
      await fetch("/api/dashboard/marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekStart: data.weekStart,
          channel,
          newLeads,
          goalLeads,
        }),
      });
    } catch {
      // silently fail; user can retry
    }
  }

  function handleLeadsChange(channel: string, value: string) {
    setEditLeads((prev) => ({ ...prev, [channel]: value }));
  }

  function handleGoalChange(channel: string, value: string) {
    setEditGoals((prev) => ({ ...prev, [channel]: value }));
  }

  function handleBlur(channel: string) {
    if (saveTimeouts.current[channel]) clearTimeout(saveTimeouts.current[channel]);
    saveTimeouts.current[channel] = setTimeout(() => {
      const leads = parseInt(editLeads[channel] ?? "0", 10);
      const goals = parseInt(editGoals[channel] ?? "0", 10);
      void saveEntry(channel, isNaN(leads) ? 0 : leads, isNaN(goals) ? 0 : goals);
    }, 300);
  }

  const wStart = startOfWeek(weekDate, { weekStartsOn: 1 });
  const wEnd = endOfWeek(weekDate, { weekStartsOn: 1 });

  // Calculate totals and variance
  function sumCol(key: keyof WeeklyChannelRow): number {
    if (!data) return 0;
    return data.rows.reduce((s, r) => {
      const v = r[key];
      return s + (typeof v === "number" ? v : 0);
    }, 0);
  }

  const totalNewLeads = data?.rows.reduce((s, r) => s + (parseInt(editLeads[r.channel] ?? "0", 10) || 0), 0) ?? 0;
  const totalGoal = data?.rows.reduce((s, r) => s + (parseInt(editGoals[r.channel] ?? "0", 10) || 0), 0) ?? 0;
  const totalCreated = sumCol("newPatientsCreated");
  const totalScheduled = sumCol("newPatientsScheduled");
  const totalBookingPct = totalNewLeads > 0 ? Math.round((totalScheduled / totalNewLeads) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Week picker */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setWeekDate((d) => subWeeks(d, 1))}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
        >
          ← Prev
        </button>
        <span className="text-sm font-medium text-slate-700">
          {format(wStart, "MMM d")} – {format(wEnd, "MMM d, yyyy")}
        </span>
        <button
          onClick={() => setWeekDate((d) => addWeeks(d, 1))}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
        >
          Next →
        </button>
        <button
          onClick={() => setWeekDate(startOfWeek(new Date(), { weekStartsOn: 1 }))}
          className="rounded-lg border border-teal-300 px-3 py-1.5 text-sm text-teal-700 hover:bg-teal-50 transition-colors"
        >
          This Week
        </button>
      </div>

      {loading && <p className="text-slate-500">Loading...</p>}
      {error && <p className="text-red-500">{error}</p>}

      {!loading && !error && data && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Channel</th>
                <th className="px-4 py-3 text-center font-semibold text-slate-600">New Leads</th>
                <th className="px-4 py-3 text-center font-semibold text-slate-600">Goal</th>
                <th className="px-4 py-3 text-center font-semibold text-slate-600">New Pts Created</th>
                <th className="px-4 py-3 text-center font-semibold text-slate-600">New Pts Scheduled</th>
                <th className="px-4 py-3 text-center font-semibold text-slate-600">Booking %</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row, i) => {
                const leads = parseInt(editLeads[row.channel] ?? "0", 10) || 0;
                const scheduledVal = row.newPatientsScheduled;
                const bookingPct = leads > 0 ? Math.round((scheduledVal / leads) * 100) : 0;
                return (
                  <tr
                    key={row.channel}
                    className={cn(
                      "border-b border-slate-100 hover:bg-slate-50 transition-colors",
                      i % 2 === 0 ? "bg-white" : "bg-slate-50/50"
                    )}
                  >
                    <td className="px-4 py-3 font-medium text-slate-700">{row.channel}</td>
                    <td className="px-4 py-3 text-center">
                      <input
                        type="number"
                        min={0}
                        value={editLeads[row.channel] ?? "0"}
                        onChange={(e) => handleLeadsChange(row.channel, e.target.value)}
                        onBlur={() => handleBlur(row.channel)}
                        className="w-16 rounded border border-slate-200 px-2 py-1 text-center text-sm focus:border-teal-400 focus:outline-none focus:ring-1 focus:ring-teal-400"
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <input
                        type="number"
                        min={0}
                        value={editGoals[row.channel] ?? "0"}
                        onChange={(e) => handleGoalChange(row.channel, e.target.value)}
                        onBlur={() => handleBlur(row.channel)}
                        className="w-16 rounded border border-slate-200 px-2 py-1 text-center text-sm focus:border-teal-400 focus:outline-none focus:ring-1 focus:ring-teal-400"
                      />
                    </td>
                    <td className="px-4 py-3 text-center text-slate-700">{row.newPatientsCreated}</td>
                    <td className="px-4 py-3 text-center text-slate-700">{row.newPatientsScheduled}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={cn(
                          "inline-block rounded-full px-2 py-0.5 text-xs font-semibold",
                          bookingPct >= 80
                            ? "bg-teal-100 text-teal-700"
                            : bookingPct >= 50
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-red-100 text-red-700"
                        )}
                      >
                        {bookingPct}%
                      </span>
                    </td>
                  </tr>
                );
              })}

              {/* GOAL row */}
              <tr className="border-t-2 border-slate-300 bg-blue-50 font-semibold">
                <td className="px-4 py-3 text-blue-700">GOAL</td>
                <td className="px-4 py-3 text-center text-blue-700">{totalGoal}</td>
                <td className="px-4 py-3 text-center text-blue-400">—</td>
                <td className="px-4 py-3 text-center text-blue-400">—</td>
                <td className="px-4 py-3 text-center text-blue-400">—</td>
                <td className="px-4 py-3 text-center text-blue-400">—</td>
              </tr>

              {/* VARIANCE row */}
              <tr className="bg-amber-50 font-semibold">
                <td className="px-4 py-3 text-amber-700">VARIANCE</td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={cn(
                      totalNewLeads - totalGoal >= 0 ? "text-teal-600" : "text-red-600"
                    )}
                  >
                    {totalNewLeads - totalGoal >= 0 ? "+" : ""}
                    {totalNewLeads - totalGoal}
                  </span>
                </td>
                <td className="px-4 py-3 text-center text-amber-400">—</td>
                <td className="px-4 py-3 text-center text-amber-400">—</td>
                <td className="px-4 py-3 text-center text-amber-400">—</td>
                <td className="px-4 py-3 text-center text-amber-400">—</td>
              </tr>

              {/* TOTAL row */}
              <tr className="border-t border-slate-200 bg-slate-100 font-bold">
                <td className="px-4 py-3 text-slate-700">TOTAL</td>
                <td className="px-4 py-3 text-center text-slate-700">{totalNewLeads}</td>
                <td className="px-4 py-3 text-center text-slate-700">{totalGoal}</td>
                <td className="px-4 py-3 text-center text-slate-700">{totalCreated}</td>
                <td className="px-4 py-3 text-center text-slate-700">{totalScheduled}</td>
                <td className="px-4 py-3 text-center text-slate-700">{totalBookingPct}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Tab B: Referral Sources ──────────────────────────────────────────────────

function ReferralSourcesTab() {
  const now = new Date();
  const [start, setStart] = useState<Date>(startOfMonth(now));
  const [end, setEnd] = useState<Date>(endOfMonth(now));
  const [data, setData] = useState<ReferralSourceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/dashboard/marketing?tab=referral_sources&start=${format(start, "yyyy-MM-dd")}&end=${format(end, "yyyy-MM-dd")}`
      );
      if (!res.ok) throw new Error("Failed to fetch");
      const json = (await res.json()) as ReferralSourceData;
      setData(json);
    } catch {
      setError("Failed to load referral source data.");
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return (
    <div className="space-y-6">
      {/* Date range controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600">From</label>
          <input
            type="date"
            value={format(start, "yyyy-MM-dd")}
            onChange={(e) => setStart(new Date(e.target.value))}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-teal-400 focus:outline-none focus:ring-1 focus:ring-teal-400"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600">To</label>
          <input
            type="date"
            value={format(end, "yyyy-MM-dd")}
            onChange={(e) => setEnd(new Date(e.target.value))}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-teal-400 focus:outline-none focus:ring-1 focus:ring-teal-400"
          />
        </div>
      </div>

      {loading && <p className="text-slate-500">Loading...</p>}
      {error && <p className="text-red-500">{error}</p>}

      {!loading && !error && data && (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <KpiCard label="Total Referrals" value={data.totalReferrals} />
            <KpiCard label="Total Booked" value={data.totalBooked} />
            <KpiCard label="Total Revenue" value={formatCurrency(data.totalRevenue)} />
          </div>

          {/* Bar chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 text-sm font-semibold text-slate-700">Revenue by Referral Source</h3>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={data.rows} margin={{ top: 4, right: 16, left: 8, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="referrerType"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value), "Revenue"]}
                />
                <Bar dataKey="revenue" fill="#14b8a6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Referral Source</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-600">Count</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, i) => (
                  <tr
                    key={row.referrerType}
                    className={cn(
                      "border-b border-slate-100 hover:bg-slate-50 transition-colors",
                      i % 2 === 0 ? "bg-white" : "bg-slate-50/50"
                    )}
                  >
                    <td className="px-4 py-3 text-slate-700">{row.referrerType}</td>
                    <td className="px-4 py-3 text-center text-slate-700">{row.count}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatCurrency(row.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Tab C: MD Referrals ──────────────────────────────────────────────────────

function MdReferralsTab() {
  const now = new Date();
  const [start, setStart] = useState<Date>(startOfMonth(now));
  const [end, setEnd] = useState<Date>(endOfMonth(now));
  const [data, setData] = useState<MdReferralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/dashboard/marketing?tab=md_referrals&start=${format(start, "yyyy-MM-dd")}&end=${format(end, "yyyy-MM-dd")}`
      );
      if (!res.ok) throw new Error("Failed to fetch");
      const json = (await res.json()) as MdReferralData;
      setData(json);
    } catch {
      setError("Failed to load MD referral data.");
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return (
    <div className="space-y-6">
      {/* Date range controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600">From</label>
          <input
            type="date"
            value={format(start, "yyyy-MM-dd")}
            onChange={(e) => setStart(new Date(e.target.value))}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-teal-400 focus:outline-none focus:ring-1 focus:ring-teal-400"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600">To</label>
          <input
            type="date"
            value={format(end, "yyyy-MM-dd")}
            onChange={(e) => setEnd(new Date(e.target.value))}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-teal-400 focus:outline-none focus:ring-1 focus:ring-teal-400"
          />
        </div>
      </div>

      {loading && <p className="text-slate-500">Loading...</p>}
      {error && <p className="text-red-500">{error}</p>}

      {!loading && !error && data && (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <KpiCard label="Total MD Referrals" value={data.totalReferrals} />
            <KpiCard label="Booked %" value={`${data.bookedPct}%`} />
            <KpiCard label="Units Sold" value={data.unitsSold} />
            <KpiCard label="HA Revenue" value={formatCurrency(data.haRevenue)} />
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Physician</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-600">Referrals</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-600">Booked</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-600">Units</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600">HA Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, i) => (
                  <tr
                    key={row.physicianName}
                    className={cn(
                      "border-b border-slate-100 hover:bg-slate-50 transition-colors",
                      i % 2 === 0 ? "bg-white" : "bg-slate-50/50"
                    )}
                  >
                    <td className="px-4 py-3 font-medium text-slate-700">{row.physicianName}</td>
                    <td className="px-4 py-3 text-center text-slate-700">{row.referralCount}</td>
                    <td className="px-4 py-3 text-center text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        {row.bookedCount}
                        {row.referralCount > 0 && (
                          <span className="text-xs text-slate-400">
                            ({Math.round((row.bookedCount / row.referralCount) * 100)}%)
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-700">{row.unitsSold}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatCurrency(row.haRevenue)}</td>
                  </tr>
                ))}
                {data.rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      No MD referral data for this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Tab D: ENT ───────────────────────────────────────────────────────────────

function EntTab() {
  const now = new Date();
  const [start, setStart] = useState<Date>(startOfMonth(now));
  const [end, setEnd] = useState<Date>(endOfMonth(now));
  const [data, setData] = useState<EntData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/dashboard/marketing?tab=ent&start=${format(start, "yyyy-MM-dd")}&end=${format(end, "yyyy-MM-dd")}`
      );
      if (!res.ok) throw new Error("Failed to fetch");
      const json = (await res.json()) as EntData;
      setData(json);
    } catch {
      setError("Failed to load ENT data.");
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return (
    <div className="space-y-6">
      {/* Date range controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600">From</label>
          <input
            type="date"
            value={format(start, "yyyy-MM-dd")}
            onChange={(e) => setStart(new Date(e.target.value))}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-teal-400 focus:outline-none focus:ring-1 focus:ring-teal-400"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600">To</label>
          <input
            type="date"
            value={format(end, "yyyy-MM-dd")}
            onChange={(e) => setEnd(new Date(e.target.value))}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-teal-400 focus:outline-none focus:ring-1 focus:ring-teal-400"
          />
        </div>
      </div>

      {loading && <p className="text-slate-500">Loading...</p>}
      {error && <p className="text-red-500">{error}</p>}

      {!loading && !error && data && (
        <>
          {/* KPI bar */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <KpiCard label="ENT Referrals" value={data.entReferrals} />
            <KpiCard label="ENT Appointments" value={data.entAppointments} />
            <KpiCard label="Booked %" value={`${data.bookedPct}%`} />
            <KpiCard label="Conversion %" value={`${data.conversionPct}%`} />
            <KpiCard label="HA Revenue" value={formatCurrency(data.haRevenue)} />
          </div>

          {/* Bar chart: ENT referrals by physician */}
          {data.rows.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-sm font-semibold text-slate-700">ENT Referrals by Physician</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={data.rows}
                  margin={{ top: 4, right: 16, left: 8, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="physicianName"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip />
                  <Bar dataKey="referrals" name="Referrals" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="booked" name="Booked" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Physician</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-600">Referrals</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-600">Booked</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-600">Units</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-600">HA Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, i) => (
                  <tr
                    key={row.physicianName}
                    className={cn(
                      "border-b border-slate-100 hover:bg-slate-50 transition-colors",
                      i % 2 === 0 ? "bg-white" : "bg-slate-50/50"
                    )}
                  >
                    <td className="px-4 py-3 font-medium text-slate-700">{row.physicianName}</td>
                    <td className="px-4 py-3 text-center text-slate-700">{row.referrals}</td>
                    <td className="px-4 py-3 text-center text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        {row.booked}
                        {row.referrals > 0 && (
                          <span className="text-xs text-slate-400">
                            ({Math.round((row.booked / row.referrals) * 100)}%)
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-700">{row.units}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatCurrency(row.haRevenue)}</td>
                  </tr>
                ))}
                {data.rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      No ENT referral data for this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const TABS: { id: Tab; label: string }[] = [
  { id: "weekly", label: "Weekly Referral Report" },
  { id: "referral_sources", label: "Referral Sources" },
  { id: "md_referrals", label: "MD Referrals" },
  { id: "ent", label: "ENT" },
];

export default function MarketingPage() {
  const [activeTab, setActiveTab] = useState<Tab>("weekly");

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <TopBar title="Marketing & Referrals" />

      <main className="flex-1 p-6">
        {/* Tab switcher */}
        <div className="mb-6 flex gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm w-fit">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "rounded-lg px-4 py-2 text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === "weekly" && <WeeklyTab />}
        {activeTab === "referral_sources" && <ReferralSourcesTab />}
        {activeTab === "md_referrals" && <MdReferralsTab />}
        {activeTab === "ent" && <EntTab />}
      </main>
    </div>
  );
}

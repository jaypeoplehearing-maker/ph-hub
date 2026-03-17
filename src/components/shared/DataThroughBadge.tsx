"use client";

import { useEffect, useState } from "react";
import { format, differenceInHours } from "date-fns";

type IngestStatus = {
  dataThrough: string | null;
  status: "fresh" | "stale" | "none";
};

export default function DataThroughBadge() {
  const [status, setStatus] = useState<IngestStatus | null>(null);

  useEffect(() => {
    fetch("/api/ingest/status")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch ingest status");
        return res.json() as Promise<{ completedAt: string | null }>;
      })
      .then((data) => {
        if (!data.completedAt) {
          setStatus({ dataThrough: null, status: "none" });
          return;
        }
        const completedAt = new Date(data.completedAt);
        const hoursAgo = differenceInHours(new Date(), completedAt);
        setStatus({
          dataThrough: format(completedAt, "MMM d, yyyy h:mm a"),
          status: hoursAgo < 28 ? "fresh" : "stale",
        });
      })
      .catch(() => {
        setStatus({ dataThrough: null, status: "none" });
      });
  }, []);

  if (!status) {
    return (
      <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-500 animate-pulse">
        Checking data status...
      </span>
    );
  }

  if (status.status === "none") {
    return (
      <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-500">
        No data available
      </span>
    );
  }

  if (status.status === "stale") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-medium text-orange-700">
        <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
        Stale — Data Through: {status.dataThrough}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
      <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
      Data Through: {status.dataThrough}
    </span>
  );
}

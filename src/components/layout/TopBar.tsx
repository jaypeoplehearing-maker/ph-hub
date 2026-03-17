"use client";

import { useState } from "react";
import { LogOut, ChevronDown } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import DataThroughBadge from "@/components/shared/DataThroughBadge";
import GlobalFilters from "@/components/layout/GlobalFilters";

type TopBarProps = {
  title: string;
};

export default function TopBar({ title }: TopBarProps) {
  const { data: session } = useSession();
  const email = session?.user?.email ?? "";
  const [dropdownOpen, setDropdownOpen] = useState(false);

  function getInitials(email: string): string {
    const parts = email.split("@")[0].split(/[._-]/);
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("");
  }

  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-6">
      <h1 className="text-xl font-semibold text-ph-slate shrink-0">{title}</h1>

      <div className="flex items-center gap-4 flex-wrap justify-end">
        <DataThroughBadge />
        <GlobalFilters />

        {/* User avatar + dropdown */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-100 transition-colors"
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-ph-blue text-xs font-semibold text-white">
              {getInitials(email)}
            </div>
            <ChevronDown className="h-4 w-4 text-slate-500" />
          </button>

          {dropdownOpen && (
            <>
              {/* Backdrop */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setDropdownOpen(false)}
              />
              <div className="absolute right-0 top-full z-20 mt-1 w-56 rounded-lg border border-slate-200 bg-white shadow-lg">
                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="text-xs text-slate-500">Signed in as</p>
                  <p className="truncate text-sm font-medium text-slate-800">{email}</p>
                </div>
                <div className="p-1">
                  <button
                    onClick={() => signOut({ callbackUrl: "/login" })}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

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
    <header
      className="flex h-16 items-center justify-between gap-4 px-6 shrink-0"
      style={{
        background: "rgba(255,255,255,0.04)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(255,255,255,0.07)",
        boxShadow: "0 4px 24px rgba(0,0,0,0.15)",
      }}
    >
      <h1
        className="text-xl text-white shrink-0"
        style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, letterSpacing: "-0.03em" }}
      >
        {title}
      </h1>

      <div className="flex items-center gap-4 flex-wrap justify-end">
        <DataThroughBadge />
        <GlobalFilters />

        {/* User avatar + dropdown */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-2 rounded-xl px-2 py-1.5 transition-all hover:bg-white/5"
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
          >
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full text-xs text-white"
              style={{ background: "linear-gradient(135deg, #29a9e1 0%, #1a8ac4 100%)", fontFamily: "var(--font-poppins)", fontWeight: 700 }}
            >
              {getInitials(email)}
            </div>
            <ChevronDown className="h-4 w-4 text-slate-400" />
          </button>

          {dropdownOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)} />
              <div
                className="absolute right-0 top-full z-20 mt-2 w-56 rounded-xl overflow-hidden"
                style={{
                  background: "linear-gradient(135deg, rgba(13,24,41,0.95) 0%, rgba(10,17,30,0.98) 100%)",
                  backdropFilter: "blur(20px)",
                  WebkitBackdropFilter: "blur(20px)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  boxShadow: "0 16px 48px rgba(0,0,0,0.4)",
                }}
              >
                <div className="px-4 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                  <p className="text-[10px] text-slate-500" style={{ fontFamily: "var(--font-roboto)", fontWeight: 400 }}>Signed in as</p>
                  <p className="truncate text-sm text-white mt-0.5" style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, letterSpacing: "-0.01em" }}>{email}</p>
                </div>
                <div className="p-1.5">
                  <button
                    onClick={() => signOut({ callbackUrl: "/login" })}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-white/5 transition-all"
                    style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, letterSpacing: "-0.01em" }}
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

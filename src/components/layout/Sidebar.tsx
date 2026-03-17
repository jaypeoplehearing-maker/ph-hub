"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Target,
  Headphones,
  TrendingUp,
  CalendarDays,
  RefreshCw,
  Gift,
  Layers,
  Megaphone,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useSession, signOut } from "next-auth/react";

const navGroups = [
  {
    label: "Analytics",
    items: [
      { label: "Home", href: "/dashboard/home", icon: LayoutDashboard },
      { label: "KPI Center", href: "/dashboard/kpi", icon: BarChart3 },
      { label: "Patient Flow", href: "/dashboard/patient-flow", icon: Users },
      { label: "Hearing Aids", href: "/dashboard/hearing-aids", icon: Headphones },
      { label: "Goals", href: "/dashboard/goals", icon: Target },
    ],
  },
  {
    label: "Marketing",
    items: [
      { label: "Marketing & Referrals", href: "/dashboard/marketing", icon: TrendingUp },
      { label: "Monthly Recap", href: "/dashboard/monthly-recap", icon: CalendarDays },
      { label: "Recall Report", href: "/dashboard/recall", icon: RefreshCw },
      { label: "Patient Referral", href: "/dashboard/referral-tracker", icon: Gift },
    ],
  },
  {
    label: "Outreach",
    items: [
      { label: "Patient Segments", href: "/dashboard/segments", icon: Layers },
      { label: "Campaigns", href: "/dashboard/campaigns", icon: Megaphone },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const email = session?.user?.email ?? "";

  function getInitials(email: string): string {
    const parts = email.split("@")[0].split(/[._-]/);
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("");
  }

  return (
    <aside
      className="flex h-screen w-60 flex-col shrink-0"
      style={{
        background: "linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.03) 100%)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderRight: "1px solid rgba(255,255,255,0.07)",
        boxShadow: "4px 0 24px rgba(0,0,0,0.2)",
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div
          className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white shrink-0"
          style={{ background: "linear-gradient(135deg, #29a9e1 0%, #1a8ac4 100%)", boxShadow: "0 4px 16px rgba(41,169,225,0.4)" }}
        >
          PH
        </div>
        <div>
          <div className="text-sm font-semibold text-white" style={{ fontFamily: "var(--font-poppins)", letterSpacing: "-0.02em" }}>PH-Hub</div>
          <div className="text-[10px] text-slate-400" style={{ fontFamily: "var(--font-roboto)", fontWeight: 400, letterSpacing: 0 }}>People Hearing</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div
              className="px-3 mb-1.5 text-[10px] uppercase text-slate-500"
              style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, letterSpacing: "0.08em" }}
            >
              {group.label}
            </div>
            <ul className="space-y-0.5">
              {group.items.map(({ label, href, icon: Icon }) => {
                const isActive = pathname === href || pathname.startsWith(href + "/");
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200",
                        isActive
                          ? "nav-active"
                          : "text-slate-400 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-ph-blue" : "")} />
                      <span style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, fontSize: "0.8125rem", letterSpacing: "-0.01em" }}>
                        {label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User section */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", padding: "12px" }}>
        <div
          className="flex items-center gap-3 rounded-xl p-2.5 mb-1"
          style={{ background: "rgba(255,255,255,0.04)" }}
        >
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white shrink-0"
            style={{ background: "linear-gradient(135deg, #29a9e1 0%, #1a8ac4 100%)" }}
          >
            {getInitials(email)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate text-xs text-white" style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, letterSpacing: "-0.01em" }}>
              {email.split("@")[0]}
            </p>
            <p className="text-[10px] text-slate-500" style={{ fontFamily: "var(--font-roboto)", fontWeight: 400, letterSpacing: 0 }}>
              People Hearing
            </p>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-all"
          style={{ fontFamily: "var(--font-poppins)", fontWeight: 600, letterSpacing: "-0.01em" }}
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </aside>
  );
}

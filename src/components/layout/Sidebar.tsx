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
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useSession, signOut } from "next-auth/react";

const navItems = [
  { label: "Home", href: "/dashboard/home", icon: LayoutDashboard },
  { label: "Patient Flow", href: "/dashboard/patient-flow", icon: Users },
  { label: "KPI Center", href: "/dashboard/kpi", icon: BarChart3 },
  { label: "Goals", href: "/dashboard/goals", icon: Target },
  { label: "Hearing Aids", href: "/dashboard/hearing-aids", icon: Headphones },
  { label: "Marketing", href: "/dashboard/marketing", icon: TrendingUp },
  { label: "Monthly Recap", href: "/dashboard/monthly-recap", icon: CalendarDays },
  { label: "Recall Report", href: "/dashboard/recall", icon: RefreshCw },
  { label: "Patient Referral", href: "/dashboard/referral-tracker", icon: Gift },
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
    <aside className="flex h-screen w-60 flex-col bg-ph-slate text-white">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ph-blue font-bold text-white text-sm select-none">
          PH
        </div>
        <span className="text-lg font-semibold tracking-tight">PH-Hub</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2">
        <ul className="space-y-0.5">
          {navItems.map(({ label, href, icon: Icon }) => {
            const isActive = pathname === href || pathname.startsWith(href + "/");
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-ph-blue text-white"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User section */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-ph-blue text-xs font-semibold text-white shrink-0">
            {getInitials(email)}
          </div>
          <span className="truncate text-xs text-slate-300">{email}</span>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}

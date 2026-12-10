"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  Clock,
  Cpu,
  LayoutDashboard,
  Pill,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/residents", label: "Residents", icon: Users },
  { href: "/alerts", label: "Alerts", icon: Bell },
  { href: "/medications", label: "Medications", icon: Pill },
  { href: "/devices", label: "Devices", icon: Cpu },
] as const;

export function AppShell({
  children,
  connectionStatus,
  ukTime,
  activeAlertsCount,
}: {
  children: React.ReactNode;
  connectionStatus?: "connected" | "stale" | "waiting";
  ukTime?: { date: string; time: string };
  activeAlertsCount?: number;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#17324D]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#17324D] text-white">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-base font-bold tracking-tight text-[#17324D]">
                  CareWatch
                </div>
                <div className="text-xs text-[#64748B]">
                  Care Home Live Monitoring
                </div>
              </div>
            </Link>

            <nav className="flex flex-wrap items-center gap-1" aria-label="Main">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#17324D] text-white"
                        : "text-[#64748B] hover:bg-slate-100 hover:text-[#17324D]"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                    {item.href === "/alerts" &&
                    typeof activeAlertsCount === "number" &&
                    activeAlertsCount > 0 ? (
                      <span className="ml-0.5 rounded-full bg-[#DC2626] px-1.5 py-0.2 text-[11px] font-semibold text-white">
                        {activeAlertsCount}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {ukTime ? (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium tabular-nums text-[#17324D]">
                <Clock className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                <span>
                  UK {ukTime.date} {ukTime.time}
                </span>
              </div>
            ) : null}

            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium ${
                connectionStatus === "connected"
                  ? "border-[#86EFAC] bg-[#DCFCE7] text-[#166534]"
                  : connectionStatus === "stale"
                    ? "border-[#FCD34D] bg-[#FEF3C7] text-[#92400E]"
                    : "border-slate-200 bg-slate-50 text-[#64748B]"
              }`}
            >
              {connectionStatus === "connected" ? (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {connectionStatus === "connected"
                  ? "Feed Connected"
                  : connectionStatus === "stale"
                    ? "Feed Stale"
                    : "Awaiting Feed"}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}

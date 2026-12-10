"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  Clock,
  Cpu,
  LayoutDashboard,
  Menu,
  Pill,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import type { EffectiveConnectionStatus } from "@/hooks/use-dashboard";
import { formatUkDateTime } from "@/lib/timezone/uk-time";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/residents", label: "Residents", icon: Users },
  { href: "/alerts", label: "Alerts", icon: Bell },
  { href: "/medications", label: "Medications", icon: Pill },
  { href: "/devices", label: "Devices", icon: Cpu },
] as const;

const CONNECTION_BADGE: Record<
  EffectiveConnectionStatus,
  { style: string; label: string; connected: boolean }
> = {
  connected: {
    style: "border-[#86EFAC] bg-[#DCFCE7] text-[#166534]",
    label: "Feed Connected",
    connected: true,
  },
  waiting: {
    style: "border-slate-200 bg-slate-50 text-[#64748B]",
    label: "Awaiting First Message",
    connected: false,
  },
  stale: {
    style: "border-[#FCD34D] bg-[#FEF3C7] text-[#92400E]",
    label: "Feed Stale",
    connected: false,
  },
  unavailable: {
    style: "border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B]",
    label: "Feed Unavailable",
    connected: false,
  },
};

export function AppShell({
  children,
  connectionStatus = "waiting",
  ukTime,
  lastUpdateAt,
  activeAlertsCount,
}: {
  children: React.ReactNode;
  connectionStatus?: EffectiveConnectionStatus;
  ukTime?: { date: string; time: string };
  lastUpdateAt?: string | null;
  activeAlertsCount?: number;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const badge = CONNECTION_BADGE[connectionStatus];

  const renderNavLinks = (onNavigate?: () => void) =>
    NAV_ITEMS.map((item) => {
      const Icon = item.icon;
      const active = pathname === item.href;
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17324D] ${
            active
              ? "bg-[#17324D] text-white"
              : "text-[#475569] hover:bg-slate-100 hover:text-[#17324D]"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </span>
          {item.href === "/alerts" &&
          typeof activeAlertsCount === "number" &&
          activeAlertsCount > 0 ? (
            <span className="rounded-full bg-[#DC2626] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
              {activeAlertsCount}
            </span>
          ) : null}
        </Link>
      );
    });

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-[#17324D]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#17324D] text-white">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-[#17324D]">
              CareWatch
            </div>
            <div className="text-xs text-[#64748B]">Stage 1 Monitoring</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Primary navigation">
          {renderNavLinks()}
        </nav>

        <div className="border-t border-slate-200 p-4 text-xs text-[#64748B]">
          <div className="font-medium text-[#17324D]">3 Monitored Residents</div>
          <div className="mt-0.5">Rooms A, B, C • 15 IoT Sensors</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#17324D] text-white">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="font-bold text-[#17324D]">CareWatch</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#17324D]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3" aria-label="Mobile navigation">
              {renderNavLinks(() => setMobileMenuOpen(false))}
            </nav>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-slate-200 p-1.5 text-[#17324D] hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="font-bold text-[#17324D] lg:hidden">
                CareWatch
              </span>
              {lastUpdateAt !== undefined ? (
                <span className="hidden text-xs text-[#64748B] sm:inline tabular-nums">
                  Last feed update:{" "}
                  <strong className="font-medium text-[#17324D]">
                    {lastUpdateAt ? `${formatUkDateTime(lastUpdateAt)} UK` : "—"}
                  </strong>
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {ukTime ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium tabular-nums text-[#17324D]">
                  <Clock
                    className="h-3.5 w-3.5 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <span>
                    UK {ukTime.date} {ukTime.time}
                  </span>
                </div>
              ) : null}

              <div
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium ${badge.style}`}
              >
                {badge.connected ? (
                  <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{badge.label}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}

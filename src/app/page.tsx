"use client";

import { AlertCentre } from "@/components/alerts/alert-centre";
import { CareHomeFloorPlan } from "@/components/floor-plan/care-home-floor-plan";
import { EventHistoryPanel } from "@/components/events/event-history-panel";
import { AppShell } from "@/components/layout/app-shell";
import { ResidentCard } from "@/components/residents/resident-card";
import { DevSimulator } from "@/components/simulator/dev-simulator";
import { StatusBadge } from "@/components/ui/status-badge";
import { useDashboard } from "@/hooks/use-dashboard";
import { formatUkDateTime } from "@/lib/timezone/uk-time";

export default function HomePage() {
  const { data, error, isLoading, refresh, acknowledgeAlert } = useDashboard();

  return (
    <AppShell
      connectionStatus={data?.connectionStatus}
      ukTime={data?.ukTime}
      activeAlertsCount={data?.monitoring.activeRedAlerts}
    >
      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#991B1B]">
          Unable to load live dashboard: {error}
        </div>
      ) : null}

      {isLoading || !data ? (
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overview Summary Strip */}
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-[#64748B]">
                Home Status
              </div>
              <div className="mt-2 flex items-center justify-between">
                <StatusBadge status={data.monitoring.overallStatus} />
                <span className="text-xs text-[#64748B]">
                  {data.storageMode === "supabase" ? "PostgreSQL" : "Memory"}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-[#64748B]">
                Total Residents
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[#17324D]">
                {data.monitoring.residents.length}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-[#64748B]">
                Active Alerts
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[#17324D]">
                {data.monitoring.activeRedAlerts}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-[#64748B]">
                Overdue Medications
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[#17324D]">
                {data.monitoring.overdueMedications}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-[#64748B]">
                Last Feed Update (UK)
              </div>
              <div className="mt-1.5 text-sm font-semibold tabular-nums text-[#17324D]">
                {formatUkDateTime(data.lastMessageAt)}
              </div>
            </div>
          </section>

          {process.env.NODE_ENV === "development" ? (
            <DevSimulator onSent={refresh} />
          ) : null}

          <CareHomeFloorPlan dashboard={data} />

          <section>
            <h2 className="mb-3 text-base font-semibold text-[#17324D]">
              Resident Monitoring
            </h2>
            <div className="grid gap-4 lg:grid-cols-3">
              {data.monitoring.residents.map((resident) => (
                <ResidentCard
                  key={resident.residentId}
                  resident={resident}
                  dashboard={data}
                  onAcknowledge={acknowledgeAlert}
                />
              ))}
            </div>
          </section>

          <AlertCentre dashboard={data} onAcknowledge={acknowledgeAlert} />

          <EventHistoryPanel dashboard={data} />
        </div>
      )}
    </AppShell>
  );
}

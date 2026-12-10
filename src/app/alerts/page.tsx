"use client";

import { AlertCentre } from "@/components/alerts/alert-centre";
import { EventHistoryPanel } from "@/components/events/event-history-panel";
import { AppShell } from "@/components/layout/app-shell";
import { useDashboard } from "@/hooks/use-dashboard";

export default function AlertsPage() {
  const { data, error, isLoading, acknowledgeAlert } = useDashboard();

  return (
    <AppShell
      connectionStatus={data?.connectionStatus}
      ukTime={data?.ukTime}
      activeAlertsCount={data?.monitoring.activeRedAlerts}
    >
      <div className="mb-4">
        <h1 className="text-xl font-bold text-[#17324D]">Alert Centre</h1>
        <p className="text-sm text-[#64748B]">
          Review and acknowledge deduplicated possible-fall reports and inspect
          chronological device events.
        </p>
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#991B1B]">
          {error}
        </div>
      ) : null}

      {isLoading || !data ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <div className="space-y-6">
          <AlertCentre dashboard={data} onAcknowledge={acknowledgeAlert} />
          <EventHistoryPanel dashboard={data} />
        </div>
      )}
    </AppShell>
  );
}

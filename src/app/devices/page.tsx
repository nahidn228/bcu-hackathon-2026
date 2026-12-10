"use client";

import { DeviceStatusPanel } from "@/components/devices/device-status-panel";
import { EventHistoryPanel } from "@/components/events/event-history-panel";
import { AppShell } from "@/components/layout/app-shell";
import { useDashboard } from "@/hooks/use-dashboard";

export default function DevicesPage() {
  const { data, error, isLoading, effectiveConnectionStatus } = useDashboard();

  return (
    <AppShell
      connectionStatus={effectiveConnectionStatus}
      ukTime={data?.ukTime}
      lastUpdateAt={data?.lastMessageAt}
      activeAlertsCount={data?.monitoring.activeRedAlerts}
    >
      <div className="mb-4">
        <h1 className="text-xl font-bold text-[#17324D]">Devices</h1>
        <p className="text-sm text-[#64748B]">
          Current readings, health status, and update timestamps for all
          wearables and room sensors.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#991B1B]"
        >
          {error}
        </div>
      ) : null}

      {isLoading && !data ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : !data ? null : (
        <div className="space-y-6">
          <DeviceStatusPanel dashboard={data} />
          <EventHistoryPanel dashboard={data} />
        </div>
      )}
    </AppShell>
  );
}

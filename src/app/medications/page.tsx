"use client";

import { AppShell } from "@/components/layout/app-shell";
import { MedicationPanel } from "@/components/medications/medication-panel";
import { useDashboard } from "@/hooks/use-dashboard";

export default function MedicationsPage() {
  const { data, error, isLoading, effectiveConnectionStatus } = useDashboard();

  return (
    <AppShell
      connectionStatus={effectiveConnectionStatus}
      ukTime={data?.ukTime}
      lastUpdateAt={data?.lastMessageAt}
      activeAlertsCount={data?.monitoring.activeRedAlerts}
    >
      <div className="mb-4">
        <h1 className="text-xl font-bold text-[#17324D]">
          Medication Monitoring
        </h1>
        <p className="text-sm text-[#64748B]">
          Scheduled doses in UK time (Europe/London) matched against pillbox
          opening events.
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
        <MedicationPanel dashboard={data} />
      )}
    </AppShell>
  );
}

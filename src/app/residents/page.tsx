"use client";

import { AppShell } from "@/components/layout/app-shell";
import { ResidentCard } from "@/components/residents/resident-card";
import { useDashboard } from "@/hooks/use-dashboard";

export default function ResidentsPage() {
  const { data, error, isLoading, acknowledgeAlert } = useDashboard();

  return (
    <AppShell
      connectionStatus={data?.connectionStatus}
      ukTime={data?.ukTime}
      activeAlertsCount={data?.monitoring.activeRedAlerts}
    >
      <div className="mb-4">
        <h1 className="text-xl font-bold text-[#17324D]">Residents</h1>
        <p className="text-sm text-[#64748B]">
          Live locations, contextual room-device states, routines, and
          medication status.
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
      )}
    </AppShell>
  );
}

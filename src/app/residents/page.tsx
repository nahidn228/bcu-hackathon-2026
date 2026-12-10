"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { ResidentCard } from "@/components/residents/resident-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { useDashboard } from "@/hooks/use-dashboard";
import type { ResidentId } from "@/types/devices";
import { formatUkDateTime } from "@/lib/timezone/uk-time";

function ResidentsContent() {
  const {
    data,
    error,
    isLoading,
    effectiveConnectionStatus,
    acknowledgeAlert,
  } = useDashboard();
  const searchParams = useSearchParams();
  const initialSelected = searchParams.get("selected") as ResidentId | null;
  const [selectedId, setSelectedId] = useState<ResidentId>(
    initialSelected ?? "resident-01"
  );

  const selectedResident = data?.monitoring.residents.find(
    (r) => r.residentId === selectedId
  );

  const residentEvents =
    data && selectedResident
      ? data.recentEvents.filter((ev) => {
          if (ev.deviceId === selectedResident.wearableId) return true;
          if (
            ev.deviceId &&
            ev.deviceId.startsWith(`${selectedResident.assignedRoom}-`)
          ) {
            return true;
          }
          return false;
        })
      : [];

  return (
    <AppShell
      connectionStatus={effectiveConnectionStatus}
      ukTime={data?.ukTime}
      lastUpdateAt={data?.lastMessageAt}
      activeAlertsCount={data?.monitoring.activeRedAlerts}
    >
      <div className="mb-4">
        <h1 className="text-xl font-bold text-[#17324D]">Residents</h1>
        <p className="text-sm text-[#64748B]">
          Live locations, contextual room-device states, routines, and
          resident-specific event history.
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
          <div className="grid gap-4 lg:grid-cols-3">
            {data.monitoring.residents.map((resident) => (
              <div key={resident.residentId} className="flex flex-col gap-2">
                <ResidentCard
                  resident={resident}
                  dashboard={data}
                  onAcknowledge={acknowledgeAlert}
                />
                <button
                  type="button"
                  onClick={() => setSelectedId(resident.residentId)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedId === resident.residentId
                      ? "border-[#17324D] bg-[#17324D] text-white"
                      : "border-slate-200 bg-white text-[#17324D] hover:bg-slate-50"
                  }`}
                >
                  {selectedId === resident.residentId
                    ? "Inspecting Details"
                    : "Inspect Details & History"}
                </button>
              </div>
            ))}
          </div>

          {selectedResident ? (
            <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-semibold text-[#17324D]">
                    {selectedResident.residentName} — Detailed Monitoring
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Assigned Room {selectedResident.assignedRoom} •{" "}
                    {selectedResident.wearableId}
                  </p>
                </div>
                <StatusBadge status={selectedResident.status} />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    Status Rationale
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#17324D]">
                    {selectedResident.reasons.map((reason) => (
                      <li
                        key={reason}
                        className="rounded-md bg-slate-50 px-3 py-2"
                      >
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    Recent Device Events ({selectedResident.assignedRoom}-* &amp;{" "}
                    {selectedResident.wearableId})
                  </h3>
                  {residentEvents.length === 0 ? (
                    <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-[#64748B]">
                      No resident-specific state_change or fall_detected events
                      recorded yet.
                    </p>
                  ) : (
                    <div className="max-h-52 space-y-1.5 overflow-y-auto text-xs">
                      {residentEvents.slice(0, 15).map((ev) => (
                        <div
                          key={ev.id}
                          className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-1.5"
                        >
                          <span className="font-mono text-[11px] font-medium text-[#17324D]">
                            {ev.eventType} ({ev.deviceId})
                          </span>
                          <span className="tabular-nums text-[11px] text-[#64748B]">
                            {formatUkDateTime(ev.eventTime)} UK
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}

export default function ResidentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F5F7FA] p-6 text-sm text-[#64748B]">
          Loading residents...
        </div>
      }
    >
      <ResidentsContent />
    </Suspense>
  );
}

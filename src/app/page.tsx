"use client";

import Link from "next/link";
import { AlertCentre } from "@/components/alerts/alert-centre";
import { CareHomeFloorPlan } from "@/components/floor-plan/care-home-floor-plan";
import { EventHistoryPanel } from "@/components/events/event-history-panel";
import { AppShell } from "@/components/layout/app-shell";
import { ResidentCard } from "@/components/residents/resident-card";
import { DevSimulator } from "@/components/simulator/dev-simulator";
import { StatusBadge } from "@/components/ui/status-badge";
import { useDashboard } from "@/hooks/use-dashboard";
import { ROOM_DEVICE_IDS } from "@/lib/care-home/constants";
import { formatUkDateTime } from "@/lib/timezone/uk-time";

export default function HomePage() {
  const {
    data,
    error,
    isLoading,
    effectiveConnectionStatus,
    refresh,
    acknowledgeAlert,
  } = useDashboard();

  const connectedDevicesCount = data
    ? Object.values(data.residents).filter((w) => w.updatedAt !== null).length +
      ROOM_DEVICE_IDS.filter((id) => data.roomDevices[id].updatedAt !== null)
        .length
    : 0;

  const allDoses = data
    ? data.monitoring.residents.flatMap((r) => r.doses)
    : [];
  const attentionDosesCount = allDoses.filter(
    (d) =>
      d.status === "approaching" ||
      d.status === "late_pending" ||
      d.status === "taken_late"
  ).length;

  return (
    <AppShell
      connectionStatus={effectiveConnectionStatus}
      ukTime={data?.ukTime}
      lastUpdateAt={data?.lastMessageAt}
      activeAlertsCount={data?.monitoring.activeRedAlerts}
    >
      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#991B1B]"
        >
          Unable to reach monitoring backend: {error}
          {data ? " Showing last received data while retrying." : ""}
        </div>
      ) : null}

      {isLoading && !data ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      ) : !data ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-[#64748B]">
          Monitoring data is currently unavailable. Retrying automatically every
          2 seconds.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Key Metrics */}
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-[#64748B]">
                Home Status
              </div>
              <div className="mt-2">
                <StatusBadge status={data.monitoring.overallStatus} />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-[#64748B]">
                Monitored Residents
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
                Connected Devices
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[#17324D]">
                {connectedDevicesCount} / 15
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-[#64748B]">
                Medication Status
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <StatusBadge
                  status={
                    data.monitoring.overdueMedications > 0
                      ? "red"
                      : attentionDosesCount > 0
                        ? "amber"
                        : "green"
                  }
                  label={
                    data.monitoring.overdueMedications > 0
                      ? `${data.monitoring.overdueMedications} Overdue`
                      : attentionDosesCount > 0
                        ? `${attentionDosesCount} Attention`
                        : "On Track"
                  }
                />
              </div>
            </div>
          </section>

          {process.env.NODE_ENV === "development" ? (
            <DevSimulator onSent={refresh} />
          ) : null}

          {/* Resident Overview */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#17324D]">
                Resident Overview
              </h2>
              <Link
                href="/residents"
                className="text-xs font-medium text-[#17324D] hover:underline"
              >
                View resident details
              </Link>
            </div>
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

          {/* Floor Plan + Recent Alerts */}
          <div className="grid gap-6 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <CareHomeFloorPlan dashboard={data} />
            </div>
            <div className="space-y-6 xl:col-span-5">
              <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#17324D]">
                    Recent Alerts
                  </h2>
                  <Link
                    href="/alerts"
                    className="text-xs font-medium text-[#17324D] hover:underline"
                  >
                    Open Alert Centre
                  </Link>
                </div>
                {data.possibleFalls.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No possible-fall alerts recorded.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {data.possibleFalls.slice(0, 4).map((alert) => (
                      <div
                        key={alert.id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-medium text-[#17324D]">
                            {alert.residentName}
                          </div>
                          <div className="tabular-nums text-[11px] text-[#64748B]">
                            {formatUkDateTime(alert.occurredAt)} UK
                          </div>
                        </div>
                        <StatusBadge
                          status={alert.acknowledged ? "amber" : "red"}
                          label={alert.acknowledged ? "Reviewed" : "Red"}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#17324D]">
                    Recent Device Activity
                  </h2>
                  <Link
                    href="/devices"
                    className="text-xs font-medium text-[#17324D] hover:underline"
                  >
                    All devices
                  </Link>
                </div>
                {data.recentEvents.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    Awaiting first device feed message.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {data.recentEvents.slice(0, 5).map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs"
                      >
                        <span className="font-mono text-[11px] font-medium text-[#17324D]">
                          {ev.eventType}
                        </span>
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {ev.deviceId ?? "snapshot"}
                        </span>
                        <span className="tabular-nums text-[11px] text-[#64748B]">
                          {formatUkDateTime(ev.eventTime)} UK
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>

          <AlertCentre dashboard={data} onAcknowledge={acknowledgeAlert} />

          <EventHistoryPanel dashboard={data} limit={20} />
        </div>
      )}
    </AppShell>
  );
}

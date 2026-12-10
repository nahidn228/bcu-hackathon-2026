"use client";

import type { DashboardResponse } from "@/types/dashboard";
import { formatUkDateTime } from "@/lib/timezone/uk-time";
import { StatusBadge } from "@/components/ui/status-badge";

export function MedicationPanel({
  dashboard,
}: {
  dashboard: DashboardResponse;
}) {
  const allDoses = dashboard.monitoring.residents.flatMap((r) => r.doses);
  const takenOnTime = allDoses.filter((d) => d.status === "taken_on_time").length;
  const attention = allDoses.filter(
    (d) =>
      d.status === "approaching" ||
      d.status === "late_pending" ||
      d.status === "taken_late"
  ).length;
  const overdue = allDoses.filter((d) => d.status === "overdue").length;
  const upcoming = allDoses.filter((d) => d.status === "upcoming").length;

  return (
    <div className="space-y-4">
      <section className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">Taken On Time</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[#16A34A]">
            {takenOnTime}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">
            Approaching / Late
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[#D97706]">
            {attention}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">Overdue</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[#DC2626]">
            {overdue}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">Upcoming</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[#17324D]">
            {upcoming}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#17324D]">
              Resident Schedules ({dashboard.ukTime.date} UK)
            </h2>
            <p className="text-xs text-[#64748B]">
              Normal window: ±15 minutes. Maximum permitted delay: 60 minutes.
              One pillbox opening counts toward one scheduled dose.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {dashboard.monitoring.residents.map((resident) => (
            <div
              key={resident.residentId}
              className="rounded-lg border border-slate-200 p-3.5"
            >
              <div className="mb-2.5 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#17324D]">
                    {resident.residentName}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Room {resident.assignedRoom} ({resident.assignedRoom}
                    -pillbox)
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {resident.doses.map((dose) => (
                  <div
                    key={dose.doseKey}
                    className="flex items-center justify-between rounded-md bg-slate-50 px-2.5 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold tabular-nums text-[#17324D]">
                        {dose.scheduledTime} UK
                      </div>
                      <div className="text-[11px] tabular-nums text-[#64748B]">
                        {dose.pillboxOpenedAt
                          ? `Opened ${formatUkDateTime(dose.pillboxOpenedAt)} UK`
                          : "No opening recorded"}
                      </div>
                    </div>
                    <StatusBadge
                      status={dose.trafficLight}
                      label={dose.status.replaceAll("_", " ")}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

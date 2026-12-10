"use client";

import type { DashboardResponse } from "@/types/dashboard";
import { formatUkDateTime } from "@/lib/timezone/uk-time";
import { StatusBadge } from "@/components/ui/status-badge";

export function MedicationPanel({
  dashboard,
}: {
  dashboard: DashboardResponse;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#17324D]">
            Medication Monitoring
          </h2>
          <p className="text-xs text-[#64748B]">
            UK schedule (Europe/London). Normal window: ±15 minutes. Maximum
            permitted delay: 60 minutes. Pillbox opening counts as dose taken.
          </p>
        </div>
        <span className="text-xs font-medium text-[#64748B]">
          Date: {dashboard.ukTime.date} (UK)
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {dashboard.monitoring.residents.map((resident) => (
          <div
            key={resident.residentId}
            className="rounded-lg border border-slate-200 p-3.5"
          >
            <div className="mb-2 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#17324D]">
                  {resident.residentName}
                </h3>
                <p className="text-xs text-[#64748B]">
                  Room {resident.assignedRoom} ({resident.assignedRoom}-pillbox)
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
  );
}

"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { DashboardResponse } from "@/types/dashboard";
import { formatUkDateTime } from "@/lib/timezone/uk-time";
import { StatusBadge } from "@/components/ui/status-badge";

export function AlertCentre({
  dashboard,
  onAcknowledge,
}: {
  dashboard: DashboardResponse;
  onAcknowledge: (alertId: string) => Promise<void>;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleAck = async (id: string) => {
    setBusyId(id);
    try {
      await onAcknowledge(id);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#17324D]">
            Alert Centre
          </h2>
          <p className="text-xs text-[#64748B]">
            Possible-fall reports are deduplicated by device and occurrence
            time. Acknowledging preserves the original event.
          </p>
        </div>
        <StatusBadge
          status={dashboard.monitoring.activeRedAlerts > 0 ? "red" : "green"}
          label={`${dashboard.monitoring.activeRedAlerts} Active`}
        />
      </div>

      {dashboard.possibleFalls.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-sm text-[#64748B]">
          <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
          <span>No possible-fall alerts recorded yet.</span>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[#64748B]">
                <th className="py-2 pr-3 font-medium">Priority</th>
                <th className="py-2 pr-3 font-medium">Resident</th>
                <th className="py-2 pr-3 font-medium">Type</th>
                <th className="py-2 pr-3 font-medium">Occurred (UK)</th>
                <th className="py-2 pr-3 font-medium">Description</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dashboard.possibleFalls.map((alert) => (
                <tr key={alert.id} className="align-top">
                  <td className="py-2.5 pr-3">
                    <StatusBadge
                      status={alert.acknowledged ? "amber" : "red"}
                      label={alert.acknowledged ? "Reviewed" : "Red"}
                    />
                  </td>
                  <td className="py-2.5 pr-3 font-medium text-[#17324D]">
                    {alert.residentName}
                    <div className="text-[11px] font-normal text-[#64748B]">
                      {alert.deviceId}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-[#17324D]">
                    <span className="inline-flex items-center gap-1">
                      <AlertTriangle
                        className="h-3.5 w-3.5 text-[#DC2626]"
                        aria-hidden="true"
                      />
                      fall_detected
                    </span>
                    <div className="text-[11px] text-[#64748B]">
                      Copies: {alert.reportCount}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 tabular-nums text-[#17324D]">
                    {formatUkDateTime(alert.occurredAt)}
                    <div className="text-[11px] text-[#64748B]">
                      ({alert.position.x}, {alert.position.y})
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-[#17324D]">
                    Possible fall detected - Staff verification required.
                  </td>
                  <td className="py-2.5 pr-3 text-[#64748B]">
                    {alert.acknowledged ? (
                      <span>
                        Acknowledged by {alert.acknowledgedBy ?? "Staff"}
                        <div className="text-[11px] tabular-nums">
                          {formatUkDateTime(alert.acknowledgedAt)} UK
                        </div>
                      </span>
                    ) : (
                      <span className="font-medium text-[#991B1B]">
                        Unacknowledged
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-right">
                    {!alert.acknowledged ? (
                      <button
                        type="button"
                        disabled={busyId === alert.id}
                        onClick={() => void handleAck(alert.id)}
                        className="rounded-md bg-[#17324D] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#1E4163] disabled:opacity-50"
                      >
                        {busyId === alert.id ? "Saving..." : "Acknowledge"}
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#64748B]">Done</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { DashboardResponse } from "@/types/dashboard";
import { RESIDENTS } from "@/lib/care-home/constants";
import { formatUkDateTime } from "@/lib/timezone/uk-time";
import { StatusBadge } from "@/components/ui/status-badge";

export function AlertCentre({
  dashboard,
  onAcknowledge,
  showFilters = false,
}: {
  dashboard: DashboardResponse;
  onAcknowledge: (alertId: string) => Promise<void>;
  showFilters?: boolean;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<
    "all" | "red" | "amber"
  >("all");
  const [residentFilter, setResidentFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "unacknowledged" | "acknowledged"
  >("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const handleAck = async (id: string) => {
    setBusyId(id);
    try {
      await onAcknowledge(id);
      setConfirmId(null);
    } finally {
      setBusyId(null);
    }
  };

  const filteredAlerts = dashboard.possibleFalls.filter((alert) => {
    const priority = alert.acknowledged ? "amber" : "red";
    if (priorityFilter !== "all" && priority !== priorityFilter) return false;
    if (residentFilter !== "all" && alert.residentId !== residentFilter)
      return false;
    if (typeFilter !== "all" && typeFilter !== "fall_detected") return false;
    if (statusFilter === "unacknowledged" && alert.acknowledged) return false;
    if (statusFilter === "acknowledged" && !alert.acknowledged) return false;
    return true;
  });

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

      {showFilters ? (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as "all" | "red" | "amber")
            }
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[#17324D]"
          >
            <option value="all">All priorities</option>
            <option value="red">Red (Unacknowledged)</option>
            <option value="amber">Reviewed</option>
          </select>

          <select
            aria-label="Filter by resident"
            value={residentFilter}
            onChange={(e) => setResidentFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[#17324D]"
          >
            <option value="all">All residents</option>
            {RESIDENTS.map((r) => (
              <option key={r.residentId} value={r.residentId}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by alert type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[#17324D]"
          >
            <option value="all">All alert types</option>
            <option value="fall_detected">fall_detected</option>
          </select>

          <select
            aria-label="Filter by acknowledgement status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(
                e.target.value as "all" | "unacknowledged" | "acknowledged"
              )
            }
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[#17324D]"
          >
            <option value="all">All statuses</option>
            <option value="unacknowledged">Unacknowledged</option>
            <option value="acknowledged">Acknowledged</option>
          </select>
        </div>
      ) : null}

      {filteredAlerts.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-sm text-[#64748B]">
          <CheckCircle2
            className="h-4 w-4 text-[#16A34A]"
            aria-hidden="true"
          />
          <span>
            {dashboard.possibleFalls.length === 0
              ? "No possible-fall alerts recorded yet."
              : "No alerts match the selected filters."}
          </span>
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
              {filteredAlerts.map((alert) => (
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
                      confirmId === alert.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === alert.id}
                            onClick={() => void handleAck(alert.id)}
                            className="rounded-md bg-[#DC2626] px-2 py-1 text-xs font-medium text-white hover:bg-[#B91C1C] disabled:opacity-50"
                          >
                            {busyId === alert.id ? "Saving..." : "Confirm"}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === alert.id}
                            onClick={() => setConfirmId(null)}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-[#64748B] hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmId(alert.id)}
                          className="rounded-md bg-[#17324D] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#1E4163]"
                        >
                          Acknowledge
                        </button>
                      )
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

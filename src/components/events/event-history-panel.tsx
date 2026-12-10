"use client";

import { useState } from "react";
import type { DashboardResponse } from "@/types/dashboard";
import { formatUkDateTime } from "@/lib/timezone/uk-time";

export function EventHistoryPanel({
  dashboard,
}: {
  dashboard: DashboardResponse;
}) {
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [deviceFilter, setDeviceFilter] = useState<string>("");

  const filtered = dashboard.recentEvents.filter((ev) => {
    if (typeFilter !== "all" && ev.eventType !== typeFilter) return false;
    if (
      deviceFilter.trim().length > 0 &&
      !(ev.deviceId ?? "")
        .toLowerCase()
        .includes(deviceFilter.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#17324D]">
            Event History
          </h2>
          <p className="text-xs text-[#64748B]">
            Chronological log of received device messages (UTC timestamps
            preserved).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filter by event type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[#17324D]"
          >
            <option value="all">All event types</option>
            <option value="state_snapshot">state_snapshot</option>
            <option value="state_change">state_change</option>
            <option value="fall_detected">fall_detected</option>
          </select>

          <input
            type="text"
            aria-label="Filter by device ID"
            placeholder="Filter deviceId..."
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[#17324D] placeholder:text-[#64748B]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-xs text-[#64748B]">
          No matching device events recorded yet.
        </div>
      ) : (
        <div className="max-h-80 overflow-y-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[#64748B]">
                <th className="py-2 pr-3 font-medium">Event Time (UK)</th>
                <th className="py-2 pr-3 font-medium">UTC</th>
                <th className="py-2 pr-3 font-medium">Type</th>
                <th className="py-2 font-medium">Device</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.slice(0, 50).map((ev) => (
                <tr key={ev.id}>
                  <td className="py-2 pr-3 tabular-nums text-[#17324D]">
                    {formatUkDateTime(ev.eventTime)}
                  </td>
                  <td className="py-2 pr-3 font-mono text-[11px] text-[#64748B]">
                    {ev.eventTime}
                  </td>
                  <td className="py-2 pr-3 font-mono text-[11px] font-medium text-[#17324D]">
                    {ev.eventType}
                  </td>
                  <td className="py-2 font-mono text-[11px] text-[#64748B]">
                    {ev.deviceId ?? "all (snapshot)"}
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

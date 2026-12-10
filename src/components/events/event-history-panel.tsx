"use client";

import { Fragment, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { DashboardResponse } from "@/types/dashboard";
import { formatUkDateTime } from "@/lib/timezone/uk-time";

export function EventHistoryPanel({
  dashboard,
  limit = 50,
}: {
  dashboard: DashboardResponse;
  limit?: number;
}) {
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [deviceFilter, setDeviceFilter] = useState<string>("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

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
            preserved alongside UK local time).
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
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[#64748B]">
                <th className="w-6 py-2 pr-1" />
                <th className="py-2 pr-3 font-medium">Event Time (UK)</th>
                <th className="py-2 pr-3 font-medium">UTC</th>
                <th className="py-2 pr-3 font-medium">Type</th>
                <th className="py-2 font-medium">Device</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.slice(0, limit).map((ev) => {
                const isExpanded = expandedId === ev.id;
                return (
                  <Fragment key={ev.id}>
                    <tr
                      className="cursor-pointer hover:bg-slate-50"
                      onClick={() =>
                        setExpandedId((prev) => (prev === ev.id ? null : ev.id))
                      }
                    >
                      <td className="py-2 pr-1 text-[#64748B]">
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </td>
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
                    {isExpanded ? (
                      <tr>
                        <td colSpan={5} className="bg-slate-50 px-4 py-2.5">
                          <pre className="overflow-x-auto font-mono text-[11px] text-[#17324D]">
                            {JSON.stringify(ev.payload, null, 2)}
                          </pre>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

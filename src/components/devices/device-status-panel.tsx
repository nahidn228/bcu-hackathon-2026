"use client";

import type { DashboardResponse } from "@/types/dashboard";
import { ROOM_DEVICE_IDS } from "@/lib/care-home/constants";
import { formatUkDateTime } from "@/lib/timezone/uk-time";

function getDeviceHealth(
  updatedAt: string | null,
  serverTimeUtc: string
): { label: string; style: string } {
  if (!updatedAt) {
    return {
      label: "Awaiting reading",
      style: "border-slate-200 bg-slate-50 text-[#64748B]",
    };
  }
  const ageMs = Date.parse(serverTimeUtc) - Date.parse(updatedAt);
  if (Number.isNaN(ageMs) || ageMs > 30_000) {
    return {
      label: "Stale (>30s)",
      style: "border-[#FCD34D] bg-[#FEF3C7] text-[#92400E]",
    };
  }
  return {
    label: "Active",
    style: "border-[#86EFAC] bg-[#DCFCE7] text-[#166534]",
  };
}

export function DeviceStatusPanel({
  dashboard,
}: {
  dashboard: DashboardResponse;
}) {
  const wearables = Object.values(dashboard.residents);
  const reportingCount =
    wearables.filter((w) => w.updatedAt !== null).length +
    ROOM_DEVICE_IDS.filter((id) => dashboard.roomDevices[id].updatedAt !== null)
      .length;

  return (
    <div className="space-y-4">
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">
            Devices Reporting
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[#17324D]">
            {reportingCount} / 15
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">
            Total Messages
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[#17324D]">
            {dashboard.totalMessagesProcessed}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">
            Total Heartbeats
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[#17324D]">
            {dashboard.totalHeartbeats}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">
            Last Heartbeat (UK)
          </div>
          <div className="mt-1.5 text-sm font-semibold tabular-nums text-[#17324D]">
            {formatUkDateTime(dashboard.lastHeartbeatAt)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-[#64748B]">
            Storage Backend
          </div>
          <div className="mt-1.5 text-sm font-semibold text-[#17324D]">
            {dashboard.storageMode === "supabase"
              ? "Supabase PostgreSQL"
              : "In-Memory Fallback"}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-3">
          <h2 className="text-base font-semibold text-[#17324D]">
            All 15 IoT Devices
          </h2>
          <p className="text-xs text-[#64748B]">
            Distinguishes missing initial readings from stale sensors (&gt;30s
            without an update). Room states are contextual observations.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[#64748B]">
                <th className="py-2 pr-3 font-medium">Device ID</th>
                <th className="py-2 pr-3 font-medium">Category</th>
                <th className="py-2 pr-3 font-medium">Room / Resident</th>
                <th className="py-2 pr-3 font-medium">Current Reading</th>
                <th className="py-2 pr-3 font-medium">Health</th>
                <th className="py-2 font-medium">Last Updated (UK)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {wearables.map((w) => {
                const health = getDeviceHealth(
                  w.updatedAt,
                  dashboard.serverTimeUtc
                );
                return (
                  <tr key={w.deviceId}>
                    <td className="py-2 pr-3 font-mono text-[11px] font-medium text-[#17324D]">
                      {w.deviceId}
                    </td>
                    <td className="py-2 pr-3 text-[#64748B]">Wearable</td>
                    <td className="py-2 pr-3 text-[#17324D]">
                      {w.residentName}
                    </td>
                    <td className="py-2 pr-3 tabular-nums text-[#17324D]">
                      {w.position ? `(${w.position.x}, ${w.position.y})` : "—"}
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${health.style}`}
                      >
                        {health.label}
                      </span>
                    </td>
                    <td className="py-2 tabular-nums text-[#64748B]">
                      {formatUkDateTime(w.updatedAt)}
                    </td>
                  </tr>
                );
              })}

              {ROOM_DEVICE_IDS.map((deviceId) => {
                const d = dashboard.roomDevices[deviceId];
                const category = deviceId.split("-")[1];
                const health = getDeviceHealth(
                  d.updatedAt,
                  dashboard.serverTimeUtc
                );
                return (
                  <tr key={deviceId}>
                    <td className="py-2 pr-3 font-mono text-[11px] font-medium text-[#17324D]">
                      {d.deviceId}
                    </td>
                    <td className="py-2 pr-3 capitalize text-[#64748B]">
                      {category}
                    </td>
                    <td className="py-2 pr-3 text-[#17324D]">Room {d.room}</td>
                    <td className="py-2 pr-3 capitalize text-[#17324D]">
                      {d.state ?? "—"}
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${health.style}`}
                      >
                        {health.label}
                      </span>
                    </td>
                    <td className="py-2 tabular-nums text-[#64748B]">
                      {formatUkDateTime(d.updatedAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

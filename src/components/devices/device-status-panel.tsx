"use client";

import type { DashboardResponse } from "@/types/dashboard";
import { ROOM_DEVICE_IDS } from "@/lib/care-home/constants";
import { formatUkDateTime } from "@/lib/timezone/uk-time";

export function DeviceStatusPanel({
  dashboard,
}: {
  dashboard: DashboardResponse;
}) {
  const wearables = Object.values(dashboard.residents);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-3">
        <h2 className="text-base font-semibold text-[#17324D]">
          Device Monitoring
        </h2>
        <p className="text-xs text-[#64748B]">
          Latest state and update timestamps for all 3 wearables and 12 room
          sensors. Room states are contextual observations.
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
              <th className="py-2 font-medium">Last Updated (UK)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {wearables.map((w) => (
              <tr key={w.deviceId}>
                <td className="py-2 pr-3 font-mono text-[11px] font-medium text-[#17324D]">
                  {w.deviceId}
                </td>
                <td className="py-2 pr-3 text-[#64748B]">Wearable</td>
                <td className="py-2 pr-3 text-[#17324D]">{w.residentName}</td>
                <td className="py-2 pr-3 tabular-nums text-[#17324D]">
                  {w.position ? `(${w.position.x}, ${w.position.y})` : "—"}
                </td>
                <td className="py-2 tabular-nums text-[#64748B]">
                  {formatUkDateTime(w.updatedAt)}
                </td>
              </tr>
            ))}

            {ROOM_DEVICE_IDS.map((deviceId) => {
              const d = dashboard.roomDevices[deviceId];
              const category = deviceId.split("-")[1];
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
  );
}

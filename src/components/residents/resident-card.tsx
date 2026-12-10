"use client";

import {
  AlertTriangle,
  BedDouble,
  Coffee,
  DoorOpen,
  MapPin,
  Pill,
  Radio,
} from "lucide-react";
import type { DashboardResponse } from "@/types/dashboard";
import type { ResidentMonitoringSummary } from "@/lib/monitoring/status-engine";
import { formatUkDateTime } from "@/lib/timezone/uk-time";
import { StatusBadge } from "@/components/ui/status-badge";

export function ResidentCard({
  resident,
  dashboard,
  onAcknowledge,
}: {
  resident: ResidentMonitoringSummary;
  dashboard: DashboardResponse;
  onAcknowledge?: (alertId: string) => Promise<void>;
}) {
  const room = resident.assignedRoom;
  const door = dashboard.roomDevices[`${room}-door`];
  const bed = dashboard.roomDevices[`${room}-bed`];
  const kettle = dashboard.roomDevices[`${room}-kettle`];
  const pillbox = dashboard.roomDevices[`${room}-pillbox`];

  const activeFall = dashboard.possibleFalls.find(
    (f) => f.residentId === resident.residentId && !f.acknowledged
  );

  const wearableConnected = resident.positionUpdatedAt !== null;

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#17324D]">
              {resident.residentName}
            </h3>
            <p className="text-xs text-[#64748B]">
              Room {room} • {resident.wearableId}
            </p>
          </div>
          <StatusBadge status={resident.status} />
        </div>

        {activeFall ? (
          <div className="mt-3 rounded-lg border border-[#FCA5A5] bg-[#FEE2E2] p-3 text-xs text-[#991B1B]">
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
                aria-hidden="true"
              />
              <div className="flex-1">
                <p className="font-semibold">
                  Possible fall detected - Staff verification required.
                </p>
                <p className="mt-0.5 tabular-nums text-[#7F1D1D]">
                  Occurred {formatUkDateTime(activeFall.occurredAt)} UK at (
                  {activeFall.position.x}, {activeFall.position.y})
                </p>
                {onAcknowledge ? (
                  <button
                    type="button"
                    onClick={() => void onAcknowledge(activeFall.id)}
                    className="mt-2 rounded-md bg-[#DC2626] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                  >
                    Acknowledge Alert
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-3 space-y-2 text-xs">
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2">
            <span className="inline-flex items-center gap-1.5 text-[#64748B]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Location
            </span>
            <span className="font-medium tabular-nums text-[#17324D]">
              {resident.areaLabel}
              {resident.position
                ? ` (${resident.position.x}, ${resident.position.y})`
                : ""}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2">
            <span className="inline-flex items-center gap-1.5 text-[#64748B]">
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              Wearable
            </span>
            <span className="font-medium tabular-nums text-[#17324D]">
              {wearableConnected
                ? `Active (${formatUkDateTime(resident.positionUpdatedAt)} UK)`
                : "Awaiting reading"}
            </span>
          </div>
        </div>

        {/* Contextual Room Device States */}
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-slate-100 px-2.5 py-1.5">
            <div className="flex items-center gap-1 text-[#64748B]">
              <DoorOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Door</span>
            </div>
            <div className="mt-0.5 font-medium capitalize text-[#17324D]">
              {door.state ?? "—"}
            </div>
          </div>

          <div className="rounded-lg border border-slate-100 px-2.5 py-1.5">
            <div className="flex items-center gap-1 text-[#64748B]">
              <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bed</span>
            </div>
            <div className="mt-0.5 font-medium capitalize text-[#17324D]">
              {bed.state ?? "—"}
            </div>
          </div>

          <div className="rounded-lg border border-slate-100 px-2.5 py-1.5">
            <div className="flex items-center gap-1 text-[#64748B]">
              <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kettle</span>
            </div>
            <div className="mt-0.5 font-medium capitalize text-[#17324D]">
              {kettle.state ?? "—"}
            </div>
          </div>

          <div className="rounded-lg border border-slate-100 px-2.5 py-1.5">
            <div className="flex items-center gap-1 text-[#64748B]">
              <Pill className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pillbox</span>
            </div>
            <div className="mt-0.5 font-medium capitalize text-[#17324D]">
              {pillbox.state ?? "—"}
            </div>
          </div>
        </div>

        {/* Medication Doses Today */}
        <div className="mt-3 border-t border-slate-100 pt-2.5">
          <div className="mb-1.5 text-xs font-medium text-[#64748B]">
            Today&apos;s Medication (UK Time)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {resident.doses.map((dose) => (
              <StatusBadge
                key={dose.doseKey}
                status={dose.trafficLight}
                label={`${dose.scheduledTime} ${dose.status.replaceAll("_", " ")}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-[#64748B]">
        Routine: Wake {resident.routine.wakeTime} • Bed{" "}
        {resident.routine.bedTime} • {resident.routine.afternoonRest}
      </div>
    </article>
  );
}

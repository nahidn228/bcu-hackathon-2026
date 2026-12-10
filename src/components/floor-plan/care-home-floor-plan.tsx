"use client";

import { useState } from "react";
import Link from "next/link";
import type { DashboardResponse } from "@/types/dashboard";
import type { ResidentId } from "@/types/devices";
import {
  FLOOR_AREAS,
  FLOOR_HEIGHT,
  FLOOR_OBJECTS,
  FLOOR_OPENINGS,
  FLOOR_WIDTH,
  isWithinFloorBounds,
} from "@/lib/care-home/floor-plan";
import { formatUkDateTime } from "@/lib/timezone/uk-time";
import { StatusBadge } from "@/components/ui/status-badge";

const RESIDENT_COLORS: Record<
  ResidentId,
  { fill: string; initials: string }
> = {
  "resident-01": { fill: "#2563EB", initials: "AM" },
  "resident-02": { fill: "#7C3AED", initials: "DR" },
  "resident-03": { fill: "#0D9488", initials: "PS" },
};

const TRAFFIC_STROKE = {
  green: "#16A34A",
  amber: "#D97706",
  red: "#DC2626",
} as const;

export function CareHomeFloorPlan({
  dashboard,
}: {
  dashboard: DashboardResponse;
}) {
  const [selectedResidentId, setSelectedResidentId] =
    useState<ResidentId | null>(null);

  const selectedResident =
    dashboard.monitoring.residents.find(
      (r) => r.residentId === selectedResidentId
    ) ?? null;

  const activeFalls = dashboard.possibleFalls.filter((f) => !f.acknowledged);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#17324D]">
            Live Floor Plan
          </h2>
          <p className="text-xs text-[#64748B]">
            600 × 330 coordinate grid (1 unit = 0.025 m). Select a resident
            marker to inspect location details.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
          {dashboard.monitoring.residents.map((r) => (
            <button
              key={r.residentId}
              type="button"
              onClick={() =>
                setSelectedResidentId((prev) =>
                  prev === r.residentId ? null : r.residentId
                )
              }
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17324D] ${
                selectedResidentId === r.residentId
                  ? "border-[#17324D] bg-slate-100 text-[#17324D]"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: RESIDENT_COLORS[r.residentId].fill }}
                aria-hidden="true"
              />
              <span className="font-medium text-[#17324D]">
                {r.residentName}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-[#F8FAFC]">
        <svg
          viewBox={`-16 -16 ${FLOOR_WIDTH + 32} ${FLOOR_HEIGHT + 32}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label="Care home floor plan showing rooms A, B, C, corridor, lounge, furniture, doors, and live resident positions"
        >
          {/* Areas */}
          {FLOOR_AREAS.map((area) => {
            const isRoom =
              area.id === "A" || area.id === "B" || area.id === "C";
            return (
              <g key={area.id}>
                <rect
                  x={area.xMin}
                  y={area.yMin}
                  width={area.xMax - area.xMin}
                  height={area.yMax - area.yMin}
                  fill={
                    isRoom
                      ? "#FFFFFF"
                      : area.id === "corridor"
                        ? "#F1F5F9"
                        : "#F8FAFC"
                  }
                  stroke="#CBD5E1"
                  strokeWidth={1.5}
                />
                <text
                  x={area.xMin + 8}
                  y={area.yMin + 16}
                  fontSize={11}
                  fontWeight={600}
                  fill="#475569"
                >
                  {area.label}
                </text>
              </g>
            );
          })}

          {/* Furniture & Room Objects */}
          {FLOOR_OBJECTS.map((obj) => {
            const w = obj.xMax - obj.xMin;
            const h = obj.yMax - obj.yMin;
            const roomPrefix =
              obj.area === "A" || obj.area === "B" || obj.area === "C"
                ? obj.area
                : null;

            const isBedOccupied =
              roomPrefix &&
              obj.kind === "bed" &&
              dashboard.roomDevices[`${roomPrefix}-bed`].state === "occupied";
            const isKettleHeating =
              roomPrefix &&
              obj.kind === "kettle" &&
              dashboard.roomDevices[`${roomPrefix}-kettle`].state === "heating";

            let fill = "#E2E8F0";
            let stroke = "#94A3B8";
            if (isBedOccupied) {
              fill = "#DBEAFE";
              stroke = "#3B82F6";
            } else if (isKettleHeating) {
              fill = "#FEF3C7";
              stroke = "#D97706";
            }

            return (
              <g key={`${obj.area}-${obj.label}`}>
                <title>
                  {obj.area} {obj.label}
                  {isBedOccupied
                    ? " (occupied)"
                    : isKettleHeating
                      ? " (heating)"
                      : ""}
                </title>
                <rect
                  x={obj.xMin}
                  y={obj.yMin}
                  width={w}
                  height={h}
                  rx={3}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={1}
                />
                <text
                  x={obj.xMin + w / 2}
                  y={obj.yMin + h / 2 + 3}
                  textAnchor="middle"
                  fontSize={8.5}
                  fontWeight={500}
                  fill="#334155"
                >
                  {obj.label}
                </text>
              </g>
            );
          })}

          {/* Doors and Openings */}
          {FLOOR_OPENINGS.map((opening) => {
            const roomMatch = opening.label.match(
              /^Room ([ABC]) to corridor$/
            );
            const roomLetter = roomMatch
              ? (roomMatch[1] as "A" | "B" | "C")
              : null;
            const doorState = roomLetter
              ? dashboard.roomDevices[`${roomLetter}-door`].state
              : null;
            const isOpen = doorState === "open";
            const isOutsideExit = opening.label === "Corridor to outside";
            const midX = (opening.x1 + opening.x2) / 2;
            const midY = (opening.y1 + opening.y2) / 2;

            return (
              <g key={opening.label}>
                <title>
                  {opening.label}
                  {doorState ? `: ${doorState}` : ""}
                </title>
                <line
                  x1={opening.x1}
                  y1={opening.y1}
                  x2={opening.x2}
                  y2={opening.y2}
                  stroke={
                    isOutsideExit
                      ? "#0284C7"
                      : isOpen
                        ? "#16A34A"
                        : "#17324D"
                  }
                  strokeWidth={4.5}
                  strokeDasharray={isOpen || isOutsideExit ? "4 3" : undefined}
                />
                {roomLetter ? (
                  <text
                    x={midX}
                    y={midY + 12}
                    textAnchor="middle"
                    fontSize={7.5}
                    fontWeight={600}
                    fill={isOpen ? "#166534" : "#475569"}
                  >
                    {roomLetter}-door ({doorState ?? "—"})
                  </text>
                ) : isOutsideExit ? (
                  <text
                    x={midX - 18}
                    y={midY + 3}
                    textAnchor="end"
                    fontSize={8}
                    fontWeight={600}
                    fill="#0369A1"
                  >
                    Exit
                  </text>
                ) : null}
              </g>
            );
          })}

          {/* Possible Fall Location Pins */}
          {activeFalls.map((fall) => {
            const cx = Math.max(8, Math.min(FLOOR_WIDTH - 8, fall.position.x));
            const cy = Math.max(8, Math.min(FLOOR_HEIGHT - 8, fall.position.y));
            return (
              <g key={fall.id}>
                <title>
                  Possible fall: {fall.residentName} at ({fall.position.x},{" "}
                  {fall.position.y})
                </title>
                <circle
                  cx={cx}
                  cy={cy}
                  r={15}
                  fill="#DC2626"
                  fillOpacity={0.18}
                  stroke="#DC2626"
                  strokeWidth={1.5}
                  strokeDasharray="3 2"
                />
                <text
                  x={cx}
                  y={cy - 18}
                  textAnchor="middle"
                  fontSize={9}
                  fontWeight={700}
                  fill="#991B1B"
                >
                  Possible Fall
                </text>
              </g>
            );
          })}

          {/* Resident Markers */}
          {dashboard.monitoring.residents.map((resident) => {
            if (!resident.position) return null;
            const inBounds = isWithinFloorBounds(resident.position);
            const cx = Math.max(
              10,
              Math.min(FLOOR_WIDTH - 10, resident.position.x)
            );
            const cy = Math.max(
              10,
              Math.min(FLOOR_HEIGHT - 10, resident.position.y)
            );
            const color = RESIDENT_COLORS[resident.residentId];
            const ringColor = TRAFFIC_STROKE[resident.status];
            const isSelected = selectedResidentId === resident.residentId;

            return (
              <g
                key={resident.residentId}
                className="cursor-pointer"
                onClick={() => setSelectedResidentId(resident.residentId)}
              >
                <title>
                  {resident.residentName} — {resident.areaLabel} (
                  {resident.position.x}, {resident.position.y})
                </title>
                {isSelected ? (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={16}
                    fill="none"
                    stroke="#17324D"
                    strokeWidth={1.5}
                    strokeDasharray="2 2"
                  />
                ) : null}
                <circle
                  cx={cx}
                  cy={cy}
                  r={12}
                  fill="#FFFFFF"
                  stroke={ringColor}
                  strokeWidth={3}
                />
                <circle cx={cx} cy={cy} r={8.5} fill={color.fill} />
                <text
                  x={cx}
                  y={cy + 3}
                  textAnchor="middle"
                  fontSize={8}
                  fontWeight={700}
                  fill="#FFFFFF"
                >
                  {color.initials}
                </text>
                <text
                  x={cx}
                  y={cy + 22}
                  textAnchor="middle"
                  fontSize={9}
                  fontWeight={600}
                  fill="#17324D"
                >
                  {resident.residentName.split(" ")[0]}
                  {!inBounds ? " (Out)" : ""}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Resident Callout or Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
        {selectedResident ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={selectedResident.status} />
              <span className="font-semibold text-[#17324D]">
                {selectedResident.residentName}
              </span>
              <span className="text-[#64748B]">
                Area:{" "}
                <strong className="text-[#17324D]">
                  {selectedResident.areaLabel}
                </strong>
              </span>
              <span className="tabular-nums text-[#64748B]">
                Coords:{" "}
                {selectedResident.position
                  ? `(${selectedResident.position.x}, ${selectedResident.position.y})`
                  : "No reading"}
              </span>
              <span className="tabular-nums text-[#64748B]">
                Updated: {formatUkDateTime(selectedResident.positionUpdatedAt)}{" "}
                UK
              </span>
            </div>
            <Link
              href={`/residents?selected=${selectedResident.residentId}`}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-[#17324D] hover:bg-slate-100"
            >
              Inspect Resident
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4 text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-[#16A34A] bg-white" />
              Green: Normal
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-[#D97706] bg-white" />
              Amber: Attention
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-[#DC2626] bg-white" />
              Red: Urgent alert
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-3.5 rounded-sm border border-[#3B82F6] bg-[#DBEAFE]" />
              Bed occupied
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-3.5 rounded-sm border border-[#D97706] bg-[#FEF3C7]" />
              Kettle heating
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

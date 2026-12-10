import type { CareHomeState, ResidentId, WearableId } from "@/types/devices";
import { RESIDENTS } from "@/lib/care-home/constants";
import {
  detectArea,
  formatAreaLabel,
  type DetectedArea,
} from "@/lib/care-home/floor-plan";
import {
  evaluateResidentMedicationSchedule,
  RESIDENT_ROUTINES,
  type EvaluatedDose,
  type ResidentRoutine,
  type TrafficLight,
} from "@/lib/medication/schedule";

export interface ResidentMonitoringSummary {
  residentId: ResidentId;
  residentName: string;
  assignedRoom: "A" | "B" | "C";
  wearableId: WearableId;
  position: { x: number; y: number } | null;
  positionUpdatedAt: string | null;
  area: DetectedArea;
  areaLabel: string;
  status: TrafficLight;
  reasons: string[];
  routine: ResidentRoutine;
  doses: EvaluatedDose[];
  activeFallAlertsCount: number;
}

export interface HomeStatusSummary {
  overallStatus: TrafficLight;
  residents: ResidentMonitoringSummary[];
  activeRedAlerts: number;
  overdueMedications: number;
}

/**
 * Centralized traffic-light status engine.
 *
 * Rules:
 * - RED: Unacknowledged possible fall detected, or medication dose overdue (>60m past scheduled time).
 * - AMBER: Medication approaching/late within 1h, or unverified location outside floor boundary.
 * - GREEN: No triggered red/amber condition. Green does NOT imply medical assessment or guaranteed safety.
 * - Room devices (door open, bed occupied, kettle heating) are contextual only and never auto-flagged dangerous.
 */
export function evaluateCareHomeStatus(
  state: CareHomeState,
  now: Date = new Date()
): HomeStatusSummary {
  const summaries: ResidentMonitoringSummary[] = RESIDENTS.map((profile) => {
    const posState = state.residents[profile.wearableId];
    const position = posState?.position ?? null;
    const area = detectArea(position);
    const areaLabel = formatAreaLabel(area);

    const activeFalls = state.possibleFalls.filter(
      (f) => f.residentId === profile.residentId && !f.acknowledged
    );

    const doses = evaluateResidentMedicationSchedule(
      profile.residentId,
      state.pillboxOpenEvents,
      now
    );

    const reasons: string[] = [];
    let status: TrafficLight = "green";

    // RED checks
    if (activeFalls.length > 0) {
      status = "red";
      reasons.push("Possible fall detected - Staff verification required.");
    }

    const overdueDoses = doses.filter((d) => d.status === "overdue");
    if (overdueDoses.length > 0) {
      status = "red";
      reasons.push(
        `Medication overdue (${overdueDoses.map((d) => d.scheduledTime).join(", ")})`
      );
    }

    // AMBER checks
    if (area === "outside") {
      if (status !== "red") status = "amber";
      reasons.push(
        "Unverified location outside the floor boundary (staff verification required)."
      );
    }

    const lateOrApproaching = doses.filter(
      (d) =>
        d.status === "late_pending" ||
        d.status === "taken_late" ||
        d.status === "approaching"
    );
    if (lateOrApproaching.length > 0) {
      if (status !== "red") status = "amber";
      for (const d of lateOrApproaching) {
        if (d.status === "late_pending") {
          reasons.push(`Medication ${d.scheduledTime} is late (within 1h window).`);
        } else if (d.status === "taken_late") {
          reasons.push(`Medication ${d.scheduledTime} taken late (within 1h window).`);
        } else {
          reasons.push(`Medication ${d.scheduledTime} window approaching.`);
        }
      }
    }

    if (reasons.length === 0) {
      reasons.push(
        "No active alerts triggered (status is observational, not a medical assessment)."
      );
    }

    return {
      residentId: profile.residentId,
      residentName: profile.name,
      assignedRoom: profile.assignedRoom,
      wearableId: profile.wearableId,
      position,
      positionUpdatedAt: posState?.updatedAt ?? null,
      area,
      areaLabel,
      status,
      reasons,
      routine: RESIDENT_ROUTINES[profile.residentId],
      doses,
      activeFallAlertsCount: activeFalls.length,
    };
  });

  let overallStatus: TrafficLight = "green";
  if (summaries.some((s) => s.status === "red")) {
    overallStatus = "red";
  } else if (summaries.some((s) => s.status === "amber")) {
    overallStatus = "amber";
  }

  return {
    overallStatus,
    residents: summaries,
    activeRedAlerts: state.possibleFalls.filter((f) => !f.acknowledged).length,
    overdueMedications: summaries.reduce(
      (acc, r) => acc + r.doses.filter((d) => d.status === "overdue").length,
      0
    ),
  };
}

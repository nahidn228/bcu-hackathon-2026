import type { PillboxOpenEvent, ResidentId } from "@/types/devices";
import { getUkDateParts, ukLocalTimeToUtc } from "@/lib/timezone/uk-time";

export interface ResidentRoutine {
  residentId: ResidentId;
  wakeTime: string;
  bedTime: string;
  afternoonRest: string;
  medicationTimes: readonly string[];
}

export const RESIDENT_ROUTINES: Record<ResidentId, ResidentRoutine> = {
  "resident-01": {
    residentId: "resident-01",
    wakeTime: "07:30",
    bedTime: "21:30",
    afternoonRest: "Does not usually nap.",
    medicationTimes: ["07:45", "13:00", "19:30"],
  },
  "resident-02": {
    residentId: "resident-02",
    wakeTime: "08:00",
    bedTime: "22:00",
    afternoonRest: "Usually naps in his room from about 13:30 to 14:15.",
    medicationTimes: ["09:00", "12:30", "19:00"],
  },
  "resident-03": {
    residentId: "resident-03",
    wakeTime: "06:45",
    bedTime: "21:00",
    afternoonRest: "Sometimes takes a short nap after lunch, around 14:00.",
    medicationTimes: ["08:00", "20:00"],
  },
};

export type DoseStatus =
  | "taken_on_time"
  | "taken_late"
  | "overdue"
  | "late_pending"
  | "approaching"
  | "upcoming";

export type TrafficLight = "green" | "amber" | "red";

export interface EvaluatedDose {
  doseKey: string;
  residentId: ResidentId;
  ukDate: string;
  scheduledTime: string;
  scheduledAtUtc: string;
  normalWindowStartUtc: string;
  normalWindowEndUtc: string;
  maxDeadlineUtc: string;
  status: DoseStatus;
  trafficLight: TrafficLight;
  pillboxOpenedAt: string | null;
}

const FIFTEEN_MIN_MS = 15 * 60_000;
const THIRTY_MIN_MS = 30 * 60_000;
const SIXTY_MIN_MS = 60 * 60_000;

export function evaluateResidentMedicationSchedule(
  residentId: ResidentId,
  pillboxOpenEvents: readonly PillboxOpenEvent[],
  now: Date = new Date()
): EvaluatedDose[] {
  const routine = RESIDENT_ROUTINES[residentId];
  const { ukDateString } = getUkDateParts(now);
  const nowMs = now.getTime();

  // Only consider this resident's pillbox openings from today's UK date (or within 15m before 00:00)
  const residentOpenings = pillboxOpenEvents
    .filter((ev) => ev.residentId === residentId)
    .map((ev) => ({ ...ev, ms: Date.parse(ev.openedAt) }))
    .filter((ev) => !Number.isNaN(ev.ms))
    .sort((a, b) => a.ms - b.ms);

  const usedOpeningIds = new Set<string>();

  return routine.medicationTimes.map((scheduledTime) => {
    const scheduledDate = ukLocalTimeToUtc(ukDateString, scheduledTime);
    const scheduledMs = scheduledDate.getTime();
    const windowStartMs = scheduledMs - FIFTEEN_MIN_MS;
    const windowEndMs = scheduledMs + FIFTEEN_MIN_MS;
    const maxDeadlineMs = scheduledMs + SIXTY_MIN_MS;

    // Match the earliest unused pillbox opening within [scheduled - 15m, scheduled + 60m]
    const matchedOpening = residentOpenings.find(
      (ev) =>
        !usedOpeningIds.has(ev.id) &&
        ev.ms >= windowStartMs &&
        ev.ms <= maxDeadlineMs
    );

    if (matchedOpening) {
      usedOpeningIds.add(matchedOpening.id);
      const onTime = matchedOpening.ms <= windowEndMs;
      return {
        doseKey: `${residentId}::${ukDateString}::${scheduledTime}`,
        residentId,
        ukDate: ukDateString,
        scheduledTime,
        scheduledAtUtc: scheduledDate.toISOString(),
        normalWindowStartUtc: new Date(windowStartMs).toISOString(),
        normalWindowEndUtc: new Date(windowEndMs).toISOString(),
        maxDeadlineUtc: new Date(maxDeadlineMs).toISOString(),
        status: onTime ? "taken_on_time" : "taken_late",
        trafficLight: onTime ? "green" : "amber",
        pillboxOpenedAt: matchedOpening.openedAt,
      };
    }

    let status: DoseStatus;
    let trafficLight: TrafficLight;

    if (nowMs > maxDeadlineMs) {
      status = "overdue";
      trafficLight = "red";
    } else if (nowMs > windowEndMs) {
      status = "late_pending";
      trafficLight = "amber";
    } else if (nowMs >= scheduledMs - THIRTY_MIN_MS) {
      status = "approaching";
      trafficLight = "amber";
    } else {
      status = "upcoming";
      trafficLight = "green";
    }

    return {
      doseKey: `${residentId}::${ukDateString}::${scheduledTime}`,
      residentId,
      ukDate: ukDateString,
      scheduledTime,
      scheduledAtUtc: scheduledDate.toISOString(),
      normalWindowStartUtc: new Date(windowStartMs).toISOString(),
      normalWindowEndUtc: new Date(windowEndMs).toISOString(),
      maxDeadlineUtc: new Date(maxDeadlineMs).toISOString(),
      status,
      trafficLight,
      pillboxOpenedAt: null,
    };
  });
}

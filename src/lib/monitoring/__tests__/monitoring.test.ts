import { beforeEach, describe, expect, it } from "vitest";
import { detectArea } from "@/lib/care-home/floor-plan";
import {
  MOCK_INITIAL_SNAPSHOT,
  MOCK_POSSIBLE_FALL_FIRST,
} from "@/lib/care-home/mock-data";
import {
  getCareHomeState,
  processDeviceMessage,
  resetCareHomeState,
} from "@/lib/care-home/store";
import { evaluateResidentMedicationSchedule } from "@/lib/medication/schedule";
import { evaluateCareHomeStatus } from "@/lib/monitoring/status-engine";
import { ukLocalTimeToUtc } from "@/lib/timezone/uk-time";

describe("ukLocalTimeToUtc (Europe/London DST handling)", () => {
  it("converts winter GMT time 1:1 with UTC", () => {
    const utc = ukLocalTimeToUtc("2026-12-10", "07:45");
    expect(utc.toISOString()).toBe("2026-12-10T07:45:00.000Z");
  });

  it("converts summer BST time (UTC+1) accurately", () => {
    const utc = ukLocalTimeToUtc("2026-07-15", "07:45");
    expect(utc.toISOString()).toBe("2026-07-15T06:45:00.000Z");
  });
});

describe("floor-plan area detection", () => {
  it("maps coordinates to Room A, B, C, corridor, lounge, and outside", () => {
    expect(detectArea({ x: 100, y: 60 })).toBe("A");
    expect(detectArea({ x: 350, y: 60 })).toBe("B");
    expect(detectArea({ x: 480, y: 60 })).toBe("C");
    expect(detectArea({ x: 100, y: 150 })).toBe("corridor");
    expect(detectArea({ x: 480, y: 245 })).toBe("lounge");
    expect(detectArea({ x: 610, y: 160 })).toBe("outside");
    expect(detectArea(null)).toBe("unknown");
  });
});

describe("medication schedule evaluation", () => {
  it("marks dose taken within [-15m, +15m] as green taken_on_time", () => {
    // Alice's 07:45 dose on 2026-12-10 (GMT)
    const doses = evaluateResidentMedicationSchedule(
      "resident-01",
      [
        {
          id: "open-1",
          residentId: "resident-01",
          deviceId: "A-pillbox",
          openedAt: "2026-12-10T07:50:00Z",
        },
      ],
      new Date("2026-12-10T08:00:00Z")
    );
    expect(doses[0].status).toBe("taken_on_time");
    expect(doses[0].trafficLight).toBe("green");
  });

  it("marks dose taken at +30m as amber taken_late and overdue after +60m", () => {
    // Daniel's 09:00 dose taken at 09:30 -> taken_late (amber)
    const lateDoses = evaluateResidentMedicationSchedule(
      "resident-02",
      [
        {
          id: "open-2",
          residentId: "resident-02",
          deviceId: "B-pillbox",
          openedAt: "2026-12-10T09:30:00Z",
        },
      ],
      new Date("2026-12-10T10:05:00Z")
    );
    expect(lateDoses[0].status).toBe("taken_late");
    expect(lateDoses[0].trafficLight).toBe("amber");

    // No opening by 10:05 -> overdue (red)
    const overdueDoses = evaluateResidentMedicationSchedule(
      "resident-02",
      [],
      new Date("2026-12-10T10:05:00Z")
    );
    expect(overdueDoses[0].status).toBe("overdue");
    expect(overdueDoses[0].trafficLight).toBe("red");
  });

  it("never counts one pillbox opening as multiple doses", () => {
    const doses = evaluateResidentMedicationSchedule(
      "resident-01",
      [
        {
          id: "open-single",
          residentId: "resident-01",
          deviceId: "A-pillbox",
          openedAt: "2026-12-10T07:45:00Z",
        },
      ],
      new Date("2026-12-10T14:15:00Z")
    );
    expect(doses[0].status).toBe("taken_on_time");
    expect(doses[1].status).toBe("overdue");
  });
});

describe("centralized traffic-light status engine", () => {
  beforeEach(() => {
    resetCareHomeState();
  });

  it("sets resident status to red on unacknowledged fall_detected", () => {
    processDeviceMessage(MOCK_INITIAL_SNAPSHOT);
    processDeviceMessage(MOCK_POSSIBLE_FALL_FIRST);

    const summary = evaluateCareHomeStatus(
      getCareHomeState(),
      new Date("2026-12-10T06:00:00Z")
    );
    const alice = summary.residents.find((r) => r.residentId === "resident-01");
    expect(alice?.status).toBe("red");
    expect(summary.overallStatus).toBe("red");
  });

  it("sets resident status to amber when outside floor boundary", () => {
    processDeviceMessage({
      type: "state_snapshot",
      time: "2026-12-10T06:00:00Z",
      devices: [{ deviceId: "wearable-02", position: { x: 615, y: 160 } }],
    });

    const summary = evaluateCareHomeStatus(
      getCareHomeState(),
      new Date("2026-12-10T06:00:00Z")
    );
    const daniel = summary.residents.find(
      (r) => r.residentId === "resident-02"
    );
    expect(daniel?.area).toBe("outside");
    expect(daniel?.status).toBe("amber");
  });

  it("does not flag open door, occupied bed, or heating kettle as red/amber", () => {
    processDeviceMessage(MOCK_INITIAL_SNAPSHOT);
    // At 06:00 UTC before any scheduled meds
    const summary = evaluateCareHomeStatus(
      getCareHomeState(),
      new Date("2026-12-10T06:00:00Z")
    );
    const daniel = summary.residents.find(
      (r) => r.residentId === "resident-02"
    );
    // Daniel has B-kettle heating and B-bed occupied in MOCK_INITIAL_SNAPSHOT
    expect(daniel?.status).toBe("green");
  });
});

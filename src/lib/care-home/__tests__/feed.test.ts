import { beforeEach, describe, expect, it } from "vitest";
import {
  MOCK_DEV_FEED_SEQUENCE,
  MOCK_DOOR_STATE_CHANGE,
  MOCK_INITIAL_SNAPSHOT,
  MOCK_POSSIBLE_FALL_DUPLICATE,
  MOCK_POSSIBLE_FALL_FIRST,
} from "../mock-data";
import { incomingDeviceMessageSchema } from "../schema";
import {
  getCareHomeState,
  processDeviceMessage,
  resetCareHomeState,
} from "../store";

describe("incomingDeviceMessageSchema", () => {
  it("validates all realistic mock messages", () => {
    for (const msg of MOCK_DEV_FEED_SEQUENCE) {
      const result = incomingDeviceMessageSchema.safeParse(msg);
      expect(result.success).toBe(true);
    }
  });

  it("rejects non-UTC timestamps without trailing Z", () => {
    const invalid = {
      ...MOCK_DOOR_STATE_CHANGE,
      time: "2026-12-10T10:00:07+01:00",
    };
    const result = incomingDeviceMessageSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("rejects mismatched deviceId and state pairs", () => {
    const invalidKettleState = {
      type: "state_change",
      time: "2026-12-10T10:00:07Z",
      deviceId: "A-kettle",
      state: "open",
    };
    expect(incomingDeviceMessageSchema.safeParse(invalidKettleState).success).toBe(
      false
    );

    const invalidBedState = {
      type: "state_change",
      time: "2026-12-10T10:00:07Z",
      deviceId: "B-bed",
      state: "heating",
    };
    expect(incomingDeviceMessageSchema.safeParse(invalidBedState).success).toBe(
      false
    );
  });

  it("rejects unknown deviceIds and extra properties", () => {
    const unknownWearable = {
      ...MOCK_POSSIBLE_FALL_FIRST,
      deviceId: "wearable-99",
    };
    expect(incomingDeviceMessageSchema.safeParse(unknownWearable).success).toBe(
      false
    );

    const extraProp = {
      ...MOCK_DOOR_STATE_CHANGE,
      unexpected: true,
    };
    expect(incomingDeviceMessageSchema.safeParse(extraProp).success).toBe(false);
  });
});

describe("processDeviceMessage & care home store", () => {
  beforeEach(() => {
    resetCareHomeState();
  });

  it("starts empty with no hardcoded live positions or device states", () => {
    const initial = getCareHomeState();
    expect(initial.totalMessagesProcessed).toBe(0);
    expect(initial.lastMessageAt).toBeNull();
    expect(initial.residents["wearable-01"].position).toBeNull();
    expect(initial.roomDevices["A-door"].state).toBeNull();
    expect(initial.possibleFalls).toHaveLength(0);
  });

  it("updates resident positions and room-device states on state_snapshot", () => {
    const res = processDeviceMessage(MOCK_INITIAL_SNAPSHOT);
    expect(res).toEqual({
      accepted: true,
      type: "state_snapshot",
      duplicate: false,
    });

    const state = getCareHomeState();
    expect(state.lastSnapshotAt).toBe("2026-12-10T10:00:05Z");
    expect(state.residents["wearable-01"].position).toEqual({ x: 100, y: 150 });
    expect(state.residents["wearable-02"].residentName).toBe("Daniel Reed");
    expect(state.roomDevices["B-kettle"].state).toBe("heating");
    expect(state.roomDevices["C-pillbox"].state).toBe("open");
  });

  it("updates a single room device on state_change", () => {
    processDeviceMessage(MOCK_INITIAL_SNAPSHOT);
    const res = processDeviceMessage(MOCK_DOOR_STATE_CHANGE);
    expect(res).toEqual({
      accepted: true,
      type: "state_change",
      duplicate: false,
    });

    const state = getCareHomeState();
    expect(state.roomDevices["B-door"].state).toBe("open");
    expect(state.roomDevices["B-door"].updatedAt).toBe("2026-12-10T10:00:07Z");
    expect(state.roomDevices["A-door"].state).toBe("closed");
  });

  it("records fall_detected as unconfirmed possible fall and deduplicates by deviceId + occurredAt", () => {
    processDeviceMessage(MOCK_INITIAL_SNAPSHOT);

    const first = processDeviceMessage(MOCK_POSSIBLE_FALL_FIRST);
    expect(first.duplicate).toBe(false);

    const second = processDeviceMessage(MOCK_POSSIBLE_FALL_DUPLICATE);
    expect(second.duplicate).toBe(true);
    expect(second.fallReportId).toBe(first.fallReportId);

    const state = getCareHomeState();
    expect(state.possibleFalls).toHaveLength(1);
    expect(state.possibleFalls[0]).toMatchObject({
      deviceId: "wearable-01",
      residentId: "resident-01",
      residentName: "Alice Morgan",
      occurredAt: "2026-12-10T10:00:08Z",
      position: { x: 115, y: 150 },
      firstReportedAt: "2026-12-10T10:00:08Z",
      lastReportedAt: "2026-12-10T10:00:13Z",
      reportCount: 2,
      confirmed: false,
    });

    // Resident's live snapshot position should remain independent from the fall report position
    expect(state.residents["wearable-01"].position).toEqual({ x: 100, y: 150 });
  });

  it("treats a different occurredAt on the same device as a distinct possible fall", () => {
    processDeviceMessage(MOCK_POSSIBLE_FALL_FIRST);
    processDeviceMessage({
      ...MOCK_POSSIBLE_FALL_FIRST,
      time: "2026-12-10T10:05:00Z",
      occurredAt: "2026-12-10T10:05:00Z",
    });

    const state = getCareHomeState();
    expect(state.possibleFalls).toHaveLength(2);
  });
});

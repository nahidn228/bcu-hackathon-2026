import { beforeEach, describe, expect, it } from "vitest";
import { handleFeedPayload } from "@/lib/device-feed/processor";
import {
  MOCK_DEV_FEED_SEQUENCE,
  MOCK_DOOR_STATE_CHANGE,
  MOCK_INITIAL_SNAPSHOT,
  MOCK_POSSIBLE_FALL_DUPLICATE,
  MOCK_POSSIBLE_FALL_FIRST,
} from "../mock-data";
import { incomingDeviceMessageSchema } from "../schema";
import {
  acknowledgeFallReport,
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

  it("handles heartbeat separately without creating device events", async () => {
    const res = await handleFeedPayload({ type: "heartbeat" });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.result.type).toBe("heartbeat");
    }

    const state = getCareHomeState();
    expect(state.totalHeartbeats).toBe(1);
    expect(state.lastHeartbeatAt).not.toBeNull();
    expect(state.totalMessagesProcessed).toBe(0);
    expect(state.recentEvents).toHaveLength(0);
  });

  it("rejects invalid payloads with status 400", async () => {
    const res = await handleFeedPayload({ type: "unknown_type" });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(400);
    }
  });

  it("records pillbox opening once on transition and ignores repeated open snapshots", () => {
    processDeviceMessage(MOCK_INITIAL_SNAPSHOT); // C-pillbox is open
    processDeviceMessage(MOCK_INITIAL_SNAPSHOT); // Still open in next snapshot

    const state = getCareHomeState();
    const priyaOpenings = state.pillboxOpenEvents.filter(
      (ev) => ev.residentId === "resident-03"
    );
    expect(priyaOpenings).toHaveLength(1);
  });

  it("acknowledges a fall report without deleting it", () => {
    const first = processDeviceMessage(MOCK_POSSIBLE_FALL_FIRST);
    const acked = acknowledgeFallReport(first.fallReportId!, "Nurse Elena");
    expect(acked?.acknowledged).toBe(true);
    expect(acked?.acknowledgedBy).toBe("Nurse Elena");

    const state = getCareHomeState();
    expect(state.possibleFalls).toHaveLength(1);
    expect(state.possibleFalls[0].acknowledged).toBe(true);
  });
});

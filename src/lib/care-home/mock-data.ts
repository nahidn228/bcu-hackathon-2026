import type {
  FallDetectedMessage,
  IncomingDeviceMessage,
  StateChangeMessage,
  StateSnapshotMessage,
} from "@/types/devices";

/**
 * Realistic sample payloads for local development and manual API testing.
 * These are never loaded automatically as live state.
 */
export const MOCK_INITIAL_SNAPSHOT: StateSnapshotMessage = {
  type: "state_snapshot",
  time: "2026-12-10T10:00:05Z",
  devices: [
    { deviceId: "wearable-01", position: { x: 100, y: 150 } },
    { deviceId: "wearable-02", position: { x: 350, y: 60 } },
    { deviceId: "wearable-03", position: { x: 480, y: 245 } },
    { deviceId: "A-door", state: "closed" },
    { deviceId: "A-pillbox", state: "closed" },
    { deviceId: "A-kettle", state: "idle" },
    { deviceId: "A-bed", state: "unoccupied" },
    { deviceId: "B-door", state: "closed" },
    { deviceId: "B-pillbox", state: "closed" },
    { deviceId: "B-kettle", state: "heating" },
    { deviceId: "B-bed", state: "occupied" },
    { deviceId: "C-door", state: "open" },
    { deviceId: "C-pillbox", state: "open" },
    { deviceId: "C-kettle", state: "idle" },
    { deviceId: "C-bed", state: "unoccupied" },
  ],
};

export const MOCK_DOOR_STATE_CHANGE: StateChangeMessage = {
  type: "state_change",
  time: "2026-12-10T10:00:07Z",
  deviceId: "B-door",
  state: "open",
};

export const MOCK_POSSIBLE_FALL_FIRST: FallDetectedMessage = {
  type: "fall_detected",
  time: "2026-12-10T10:00:08Z",
  deviceId: "wearable-01",
  occurredAt: "2026-12-10T10:00:08Z",
  position: { x: 115, y: 150 },
};

export const MOCK_POSSIBLE_FALL_DUPLICATE: FallDetectedMessage = {
  type: "fall_detected",
  time: "2026-12-10T10:00:13Z",
  deviceId: "wearable-01",
  occurredAt: "2026-12-10T10:00:08Z",
  position: { x: 115, y: 150 },
};

export const MOCK_FOLLOWUP_SNAPSHOT: StateSnapshotMessage = {
  type: "state_snapshot",
  time: "2026-12-10T10:00:15Z",
  devices: [
    { deviceId: "wearable-01", position: { x: 132, y: 155 } },
    { deviceId: "wearable-02", position: { x: 300, y: 118 } },
    { deviceId: "wearable-03", position: { x: 110, y: 260 } },
    { deviceId: "A-door", state: "closed" },
    { deviceId: "A-pillbox", state: "closed" },
    { deviceId: "A-kettle", state: "idle" },
    { deviceId: "A-bed", state: "unoccupied" },
    { deviceId: "B-door", state: "open" },
    { deviceId: "B-pillbox", state: "closed" },
    { deviceId: "B-kettle", state: "idle" },
    { deviceId: "B-bed", state: "unoccupied" },
    { deviceId: "C-door", state: "open" },
    { deviceId: "C-pillbox", state: "closed" },
    { deviceId: "C-kettle", state: "idle" },
    { deviceId: "C-bed", state: "unoccupied" },
  ],
};

export const MOCK_DEV_FEED_SEQUENCE: IncomingDeviceMessage[] = [
  MOCK_INITIAL_SNAPSHOT,
  MOCK_DOOR_STATE_CHANGE,
  MOCK_POSSIBLE_FALL_FIRST,
  MOCK_POSSIBLE_FALL_DUPLICATE,
  MOCK_FOLLOWUP_SNAPSHOT,
];

import type {
  CareHomeState,
  DeviceEventRecord,
  IncomingDeviceMessage,
  PillboxDeviceId,
  PossibleFallReport,
  ResidentId,
  ResidentPositionState,
  RoomDeviceId,
  RoomDeviceStatus,
  WearableId,
} from "@/types/devices";
import {
  RESIDENTS,
  RESIDENT_BY_WEARABLE,
  ROOM_DEVICE_IDS,
  getRoomFromDeviceId,
} from "./constants";

export interface ProcessMessageResult {
  accepted: true;
  type: IncomingDeviceMessage["type"] | "heartbeat";
  duplicate: boolean;
  fallReportId?: string;
}

const MAX_RECENT_EVENTS = 200;

const RESIDENT_BY_PILLBOX: Record<PillboxDeviceId, ResidentId> = {
  "A-pillbox": "resident-01",
  "B-pillbox": "resident-02",
  "C-pillbox": "resident-03",
};

const globalForStore = globalThis as typeof globalThis & {
  __careHomeState?: CareHomeState;
};

function createInitialState(): CareHomeState {
  const residents = {} as Record<WearableId, ResidentPositionState>;
  for (const resident of RESIDENTS) {
    residents[resident.wearableId] = {
      residentId: resident.residentId,
      residentName: resident.name,
      assignedRoom: resident.assignedRoom,
      deviceId: resident.wearableId,
      position: null,
      updatedAt: null,
    };
  }

  const roomDevices = {} as Record<RoomDeviceId, RoomDeviceStatus>;
  for (const deviceId of ROOM_DEVICE_IDS) {
    roomDevices[deviceId] = {
      deviceId,
      room: getRoomFromDeviceId(deviceId),
      state: null,
      updatedAt: null,
    };
  }

  return {
    lastMessageAt: null,
    lastSnapshotAt: null,
    lastHeartbeatAt: null,
    totalMessagesProcessed: 0,
    totalHeartbeats: 0,
    residents,
    roomDevices,
    possibleFalls: [],
    pillboxOpenEvents: [],
    recentEvents: [],
  };
}

function getStore(): CareHomeState {
  if (!globalForStore.__careHomeState) {
    globalForStore.__careHomeState = createInitialState();
  }
  return globalForStore.__careHomeState;
}

export function resetCareHomeState(): void {
  globalForStore.__careHomeState = createInitialState();
}

export function getCareHomeState(): CareHomeState {
  return structuredClone(getStore());
}

export function buildFallReportId(
  deviceId: WearableId,
  occurredAt: string
): string {
  return `${deviceId}::${occurredAt}`;
}

function recordPillboxOpeningIfTransitioned(
  state: CareHomeState,
  deviceId: RoomDeviceId,
  previousState: RoomDeviceStatus["state"],
  nextState: RoomDeviceStatus["state"],
  eventTime: string
): void {
  if (!deviceId.endsWith("-pillbox")) return;
  if (nextState !== "open" || previousState === "open") return;

  const pillboxId = deviceId as PillboxDeviceId;
  const residentId = RESIDENT_BY_PILLBOX[pillboxId];
  state.pillboxOpenEvents.push({
    id: `${pillboxId}::${eventTime}`,
    residentId,
    deviceId: pillboxId,
    openedAt: eventTime,
  });
}

function appendRecentEvent(
  state: CareHomeState,
  event: DeviceEventRecord
): void {
  state.recentEvents.unshift(event);
  if (state.recentEvents.length > MAX_RECENT_EVENTS) {
    state.recentEvents.length = MAX_RECENT_EVENTS;
  }
}

export function processHeartbeat(receivedAt = new Date().toISOString()): ProcessMessageResult {
  const state = getStore();
  state.lastHeartbeatAt = receivedAt;
  state.totalHeartbeats += 1;

  return {
    accepted: true,
    type: "heartbeat",
    duplicate: false,
  };
}

export function acknowledgeFallReport(
  fallReportId: string,
  acknowledgedBy = "Care Staff"
): PossibleFallReport | null {
  const state = getStore();
  const report = state.possibleFalls.find((item) => item.id === fallReportId);
  if (!report) return null;

  report.acknowledged = true;
  report.acknowledgedAt = new Date().toISOString();
  report.acknowledgedBy = acknowledgedBy;
  return structuredClone(report);
}

export function processDeviceMessage(
  message: IncomingDeviceMessage
): ProcessMessageResult {
  const state = getStore();
  state.lastMessageAt = message.time;
  state.totalMessagesProcessed += 1;

  appendRecentEvent(state, {
    id: `${message.type}::${message.time}::${state.totalMessagesProcessed}`,
    eventType: message.type,
    deviceId: "deviceId" in message ? message.deviceId : null,
    eventTime: message.time,
    payload: message,
  });

  if (message.type === "state_snapshot") {
    state.lastSnapshotAt = message.time;

    for (const reading of message.devices) {
      if ("position" in reading) {
        const current = state.residents[reading.deviceId];
        state.residents[reading.deviceId] = {
          ...current,
          position: { ...reading.position },
          updatedAt: message.time,
        };
      } else {
        const current = state.roomDevices[reading.deviceId];
        recordPillboxOpeningIfTransitioned(
          state,
          reading.deviceId,
          current.state,
          reading.state,
          message.time
        );
        state.roomDevices[reading.deviceId] = {
          ...current,
          state: reading.state,
          updatedAt: message.time,
        };
      }
    }

    return {
      accepted: true,
      type: "state_snapshot",
      duplicate: false,
    };
  }

  if (message.type === "state_change") {
    const current = state.roomDevices[message.deviceId];
    recordPillboxOpeningIfTransitioned(
      state,
      message.deviceId,
      current.state,
      message.state,
      message.time
    );
    state.roomDevices[message.deviceId] = {
      ...current,
      state: message.state,
      updatedAt: message.time,
    };

    return {
      accepted: true,
      type: "state_change",
      duplicate: false,
    };
  }

  // fall_detected: deduplicate by (deviceId, occurredAt) and keep confirmed: false
  const fallReportId = buildFallReportId(message.deviceId, message.occurredAt);
  const existing = state.possibleFalls.find(
    (report) => report.id === fallReportId
  );

  if (existing) {
    existing.lastReportedAt = message.time;
    existing.reportCount += 1;
    return {
      accepted: true,
      type: "fall_detected",
      duplicate: true,
      fallReportId,
    };
  }

  const resident = RESIDENT_BY_WEARABLE[message.deviceId];
  const newReport: PossibleFallReport = {
    id: fallReportId,
    deviceId: message.deviceId,
    residentId: resident.residentId,
    residentName: resident.name,
    occurredAt: message.occurredAt,
    position: { ...message.position },
    firstReportedAt: message.time,
    lastReportedAt: message.time,
    reportCount: 1,
    confirmed: false,
    acknowledged: false,
    acknowledgedAt: null,
    acknowledgedBy: null,
  };

  state.possibleFalls.unshift(newReport);

  return {
    accepted: true,
    type: "fall_detected",
    duplicate: false,
    fallReportId,
  };
}

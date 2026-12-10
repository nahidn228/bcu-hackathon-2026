import type {
  CareHomeState,
  IncomingDeviceMessage,
  PossibleFallReport,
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
  type: IncomingDeviceMessage["type"];
  duplicate: boolean;
  fallReportId?: string;
}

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
    totalMessagesProcessed: 0,
    residents,
    roomDevices,
    possibleFalls: [],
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
  const state = getStore();
  return structuredClone(state);
}

export function buildFallReportId(
  deviceId: WearableId,
  occurredAt: string
): string {
  return `${deviceId}::${occurredAt}`;
}

export function processDeviceMessage(
  message: IncomingDeviceMessage
): ProcessMessageResult {
  const state = getStore();
  state.lastMessageAt = message.time;
  state.totalMessagesProcessed += 1;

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
  };

  state.possibleFalls.unshift(newReport);

  return {
    accepted: true,
    type: "fall_detected",
    duplicate: false,
    fallReportId,
  };
}

export type ResidentId = "resident-01" | "resident-02" | "resident-03";
export type RoomId = "A" | "B" | "C";
export type LocationId = RoomId | "corridor" | "lounge";
export type WearableId = "wearable-01" | "wearable-02" | "wearable-03";

export type DoorDeviceId = "A-door" | "B-door" | "C-door";
export type PillboxDeviceId = "A-pillbox" | "B-pillbox" | "C-pillbox";
export type KettleDeviceId = "A-kettle" | "B-kettle" | "C-kettle";
export type BedDeviceId = "A-bed" | "B-bed" | "C-bed";

export type DoorOrPillboxDeviceId = DoorDeviceId | PillboxDeviceId;
export type RoomDeviceId = DoorOrPillboxDeviceId | KettleDeviceId | BedDeviceId;
export type DeviceId = WearableId | RoomDeviceId;

export type DoorOrPillboxState = "open" | "closed";
export type KettleState = "heating" | "idle";
export type BedState = "occupied" | "unoccupied";
export type RoomDeviceStateValue = DoorOrPillboxState | KettleState | BedState;

export interface Position {
  x: number;
  y: number;
}

export interface WearableReading {
  deviceId: WearableId;
  position: Position;
}

export type RoomDeviceReading =
  | {
      deviceId: DoorOrPillboxDeviceId;
      state: DoorOrPillboxState;
    }
  | {
      deviceId: KettleDeviceId;
      state: KettleState;
    }
  | {
      deviceId: BedDeviceId;
      state: BedState;
    };

export type SnapshotDeviceReading = WearableReading | RoomDeviceReading;

export interface StateSnapshotMessage {
  type: "state_snapshot";
  time: string;
  devices: SnapshotDeviceReading[];
}

export type StateChangeMessage = {
  type: "state_change";
  time: string;
} & RoomDeviceReading;

export interface FallDetectedMessage {
  type: "fall_detected";
  time: string;
  deviceId: WearableId;
  occurredAt: string;
  position: Position;
}

export type IncomingDeviceMessage =
  | StateSnapshotMessage
  | StateChangeMessage
  | FallDetectedMessage;

export interface ResidentPositionState {
  residentId: ResidentId;
  residentName: string;
  assignedRoom: RoomId;
  deviceId: WearableId;
  position: Position | null;
  updatedAt: string | null;
}

export interface RoomDeviceStatus {
  deviceId: RoomDeviceId;
  room: RoomId;
  state: RoomDeviceStateValue | null;
  updatedAt: string | null;
}

export interface PossibleFallReport {
  id: string;
  deviceId: WearableId;
  residentId: ResidentId;
  residentName: string;
  occurredAt: string;
  position: Position;
  firstReportedAt: string;
  lastReportedAt: string;
  reportCount: number;
  /** Always false on receipt: fall_detected reports a possible fall, not a confirmed fall. */
  confirmed: false;
  acknowledged: boolean;
  acknowledgedAt: string | null;
  acknowledgedBy: string | null;
}

export interface DeviceEventRecord {
  id: string;
  eventType: IncomingDeviceMessage["type"];
  deviceId: DeviceId | null;
  eventTime: string;
  payload: IncomingDeviceMessage;
}

export interface PillboxOpenEvent {
  id: string;
  residentId: ResidentId;
  deviceId: PillboxDeviceId;
  openedAt: string;
}

export interface CareHomeState {
  lastMessageAt: string | null;
  lastSnapshotAt: string | null;
  lastHeartbeatAt: string | null;
  totalMessagesProcessed: number;
  totalHeartbeats: number;
  residents: Record<WearableId, ResidentPositionState>;
  roomDevices: Record<RoomDeviceId, RoomDeviceStatus>;
  possibleFalls: PossibleFallReport[];
  pillboxOpenEvents: PillboxOpenEvent[];
  recentEvents: DeviceEventRecord[];
}

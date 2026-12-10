import type {
  BedDeviceId,
  DoorDeviceId,
  KettleDeviceId,
  PillboxDeviceId,
  ResidentId,
  RoomDeviceId,
  RoomId,
  WearableId,
} from "@/types/devices";

export interface ResidentProfile {
  residentId: ResidentId;
  name: string;
  assignedRoom: RoomId;
  wearableId: WearableId;
}

export const RESIDENTS: readonly ResidentProfile[] = [
  {
    residentId: "resident-01",
    name: "Alice Morgan",
    assignedRoom: "A",
    wearableId: "wearable-01",
  },
  {
    residentId: "resident-02",
    name: "Daniel Reed",
    assignedRoom: "B",
    wearableId: "wearable-02",
  },
  {
    residentId: "resident-03",
    name: "Priya Shah",
    assignedRoom: "C",
    wearableId: "wearable-03",
  },
] as const;

export const RESIDENT_BY_WEARABLE: Record<WearableId, ResidentProfile> = {
  "wearable-01": RESIDENTS[0],
  "wearable-02": RESIDENTS[1],
  "wearable-03": RESIDENTS[2],
};

export const WEARABLE_IDS = [
  "wearable-01",
  "wearable-02",
  "wearable-03",
] as const satisfies readonly WearableId[];

export const DOOR_DEVICE_IDS = [
  "A-door",
  "B-door",
  "C-door",
] as const satisfies readonly DoorDeviceId[];

export const PILLBOX_DEVICE_IDS = [
  "A-pillbox",
  "B-pillbox",
  "C-pillbox",
] as const satisfies readonly PillboxDeviceId[];

export const KETTLE_DEVICE_IDS = [
  "A-kettle",
  "B-kettle",
  "C-kettle",
] as const satisfies readonly KettleDeviceId[];

export const BED_DEVICE_IDS = [
  "A-bed",
  "B-bed",
  "C-bed",
] as const satisfies readonly BedDeviceId[];

export const ROOM_DEVICE_IDS: readonly RoomDeviceId[] = [
  ...DOOR_DEVICE_IDS,
  ...PILLBOX_DEVICE_IDS,
  ...KETTLE_DEVICE_IDS,
  ...BED_DEVICE_IDS,
];

export function getRoomFromDeviceId(deviceId: RoomDeviceId): RoomId {
  return deviceId.charAt(0) as RoomId;
}

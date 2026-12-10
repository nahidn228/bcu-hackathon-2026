import { z } from "zod";
import {
  BED_DEVICE_IDS,
  DOOR_DEVICE_IDS,
  KETTLE_DEVICE_IDS,
  PILLBOX_DEVICE_IDS,
  WEARABLE_IDS,
} from "./constants";

/**
 * UTC ISO 8601 date-time string ending in 'Z', matching the challenge brief's
 * `utcTime` definition (`format: "date-time"`, `pattern: "Z$"`).
 */
export const utcTimeSchema = z
  .string()
  .datetime({ offset: false })
  .refine((value) => value.endsWith("Z"), {
    message: "Timestamp must be in UTC and end with 'Z'",
  });

export const wearableIdSchema = z.enum(WEARABLE_IDS);

export const positionSchema = z
  .object({
    x: z.number().finite(),
    y: z.number().finite(),
  })
  .strict();

export const wearableReadingSchema = z
  .object({
    deviceId: wearableIdSchema,
    position: positionSchema,
  })
  .strict();

const doorOrPillboxIdSchema = z.enum([
  ...DOOR_DEVICE_IDS,
  ...PILLBOX_DEVICE_IDS,
]);

const kettleIdSchema = z.enum(KETTLE_DEVICE_IDS);
const bedIdSchema = z.enum(BED_DEVICE_IDS);

export const doorOrPillboxReadingSchema = z
  .object({
    deviceId: doorOrPillboxIdSchema,
    state: z.enum(["open", "closed"]),
  })
  .strict();

export const kettleReadingSchema = z
  .object({
    deviceId: kettleIdSchema,
    state: z.enum(["heating", "idle"]),
  })
  .strict();

export const bedReadingSchema = z
  .object({
    deviceId: bedIdSchema,
    state: z.enum(["occupied", "unoccupied"]),
  })
  .strict();

export const roomDeviceReadingSchema = z.union([
  doorOrPillboxReadingSchema,
  kettleReadingSchema,
  bedReadingSchema,
]);

export const snapshotDeviceReadingSchema = z.union([
  wearableReadingSchema,
  roomDeviceReadingSchema,
]);

export const stateSnapshotSchema = z
  .object({
    type: z.literal("state_snapshot"),
    time: utcTimeSchema,
    devices: z.array(snapshotDeviceReadingSchema),
  })
  .strict();

const stateChangeDoorOrPillboxSchema = z
  .object({
    type: z.literal("state_change"),
    time: utcTimeSchema,
    deviceId: doorOrPillboxIdSchema,
    state: z.enum(["open", "closed"]),
  })
  .strict();

const stateChangeKettleSchema = z
  .object({
    type: z.literal("state_change"),
    time: utcTimeSchema,
    deviceId: kettleIdSchema,
    state: z.enum(["heating", "idle"]),
  })
  .strict();

const stateChangeBedSchema = z
  .object({
    type: z.literal("state_change"),
    time: utcTimeSchema,
    deviceId: bedIdSchema,
    state: z.enum(["occupied", "unoccupied"]),
  })
  .strict();

export const stateChangeSchema = z.union([
  stateChangeDoorOrPillboxSchema,
  stateChangeKettleSchema,
  stateChangeBedSchema,
]);

export const fallDetectedSchema = z
  .object({
    type: z.literal("fall_detected"),
    time: utcTimeSchema,
    deviceId: wearableIdSchema,
    occurredAt: utcTimeSchema,
    position: positionSchema,
  })
  .strict();

export const incomingDeviceMessageSchema = z.union([
  stateSnapshotSchema,
  stateChangeSchema,
  fallDetectedSchema,
]);

export type ValidatedIncomingDeviceMessage = z.infer<
  typeof incomingDeviceMessageSchema
>;

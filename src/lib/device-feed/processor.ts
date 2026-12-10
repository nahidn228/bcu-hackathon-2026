import type {
  CareHomeState,
  DeviceId,
  IncomingDeviceMessage,
  PillboxDeviceId,
  PossibleFallReport,
  ResidentId,
  ResidentPositionState,
  RoomDeviceId,
  RoomDeviceStatus,
  RoomDeviceStateValue,
  WearableId,
} from "@/types/devices";
import {
  RESIDENTS,
  RESIDENT_BY_WEARABLE,
  ROOM_DEVICE_IDS,
  getRoomFromDeviceId,
} from "@/lib/care-home/constants";
import { incomingDeviceMessageSchema } from "@/lib/care-home/schema";
import {
  acknowledgeFallReport as acknowledgeInMemoryFall,
  buildFallReportId,
  getCareHomeState,
  processDeviceMessage,
  processHeartbeat,
  type ProcessMessageResult,
} from "@/lib/care-home/store";
import {
  getSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export class DatabasePersistenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabasePersistenceError";
  }
}

export type FeedHandleResult =
  | { ok: true; result: ProcessMessageResult }
  | { ok: false; status: 400 | 503; error: string; details?: unknown };

function isHeartbeatObject(payload: unknown): payload is { type: "heartbeat" } {
  return (
    typeof payload === "object" &&
    payload !== null &&
    !Array.isArray(payload) &&
    (payload as Record<string, unknown>).type === "heartbeat"
  );
}

function getDeviceType(
  deviceId: DeviceId
): "wearable" | "door" | "pillbox" | "kettle" | "bed" {
  if (deviceId.startsWith("wearable-")) return "wearable";
  if (deviceId.endsWith("-door")) return "door";
  if (deviceId.endsWith("-pillbox")) return "pillbox";
  if (deviceId.endsWith("-kettle")) return "kettle";
  return "bed";
}

async function persistHeartbeatToSupabase(receivedAt: string): Promise<void> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return;

  const { data: existing, error: fetchError } = await supabase
    .from("feed_health")
    .select("total_heartbeats")
    .eq("id", 1)
    .maybeSingle();

  if (fetchError) {
    throw new DatabasePersistenceError(
      `Failed to read feed_health: ${fetchError.message}`
    );
  }

  const nextHeartbeats = Number(existing?.total_heartbeats ?? 0) + 1;
  const { error: upsertError } = await supabase.from("feed_health").upsert(
    {
      id: 1,
      last_heartbeat_at: receivedAt,
      total_heartbeats: nextHeartbeats,
    },
    { onConflict: "id" }
  );

  if (upsertError) {
    throw new DatabasePersistenceError(
      `Failed to persist heartbeat: ${upsertError.message}`
    );
  }
}

async function persistMessageToSupabase(
  message: IncomingDeviceMessage
): Promise<ProcessMessageResult> {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return processDeviceMessage(message);
  }

  // 1. Record raw event in chronological device_events log
  const { error: eventError } = await supabase.from("device_events").insert({
    event_type: message.type,
    device_id: "deviceId" in message ? message.deviceId : null,
    event_time: message.time,
    payload: message,
  });

  if (eventError) {
    throw new DatabasePersistenceError(
      `Failed to insert device_events: ${eventError.message}`
    );
  }

  // 2. Update feed_health
  const { data: healthRow, error: healthReadError } = await supabase
    .from("feed_health")
    .select("total_messages, last_snapshot_at")
    .eq("id", 1)
    .maybeSingle();

  if (healthReadError) {
    throw new DatabasePersistenceError(
      `Failed to read feed_health: ${healthReadError.message}`
    );
  }

  const { error: healthWriteError } = await supabase.from("feed_health").upsert(
    {
      id: 1,
      last_message_at: message.time,
      last_snapshot_at:
        message.type === "state_snapshot"
          ? message.time
          : (healthRow?.last_snapshot_at ?? null),
      total_messages: Number(healthRow?.total_messages ?? 0) + 1,
    },
    { onConflict: "id" }
  );

  if (healthWriteError) {
    throw new DatabasePersistenceError(
      `Failed to update feed_health: ${healthWriteError.message}`
    );
  }

  // 3. Apply message-specific updates
  if (message.type === "state_snapshot") {
    const stateRows = message.devices.map((reading) => {
      if ("position" in reading) {
        return {
          device_id: reading.deviceId,
          device_type: "wearable",
          room_id: null,
          state_value: null,
          position_x: reading.position.x,
          position_y: reading.position.y,
          updated_at: message.time,
          last_payload: reading,
        };
      }
      return {
        device_id: reading.deviceId,
        device_type: getDeviceType(reading.deviceId),
        room_id: getRoomFromDeviceId(reading.deviceId),
        state_value: reading.state,
        position_x: null,
        position_y: null,
        updated_at: message.time,
        last_payload: reading,
      };
    });

    const { error: upsertError } = await supabase
      .from("device_states")
      .upsert(stateRows, { onConflict: "device_id" });

    if (upsertError) {
      throw new DatabasePersistenceError(
        `Failed to upsert device_states: ${upsertError.message}`
      );
    }

    processDeviceMessage(message);
    return { accepted: true, type: "state_snapshot", duplicate: false };
  }

  if (message.type === "state_change") {
    const { error: upsertError } = await supabase.from("device_states").upsert(
      {
        device_id: message.deviceId,
        device_type: getDeviceType(message.deviceId),
        room_id: getRoomFromDeviceId(message.deviceId),
        state_value: message.state,
        position_x: null,
        position_y: null,
        updated_at: message.time,
        last_payload: message,
      },
      { onConflict: "device_id" }
    );

    if (upsertError) {
      throw new DatabasePersistenceError(
        `Failed to upsert state_change: ${upsertError.message}`
      );
    }

    processDeviceMessage(message);
    return { accepted: true, type: "state_change", duplicate: false };
  }

  // fall_detected: deduplicate by deviceId + occurredAt
  const dedupeKey = buildFallReportId(message.deviceId, message.occurredAt);
  const { data: existingAlert, error: alertReadError } = await supabase
    .from("alerts")
    .select("id, report_count")
    .eq("dedupe_key", dedupeKey)
    .maybeSingle();

  if (alertReadError) {
    throw new DatabasePersistenceError(
      `Failed to query alerts: ${alertReadError.message}`
    );
  }

  if (existingAlert) {
    const { error: updateAlertError } = await supabase
      .from("alerts")
      .update({
        last_reported_at: message.time,
        report_count: Number(existingAlert.report_count ?? 1) + 1,
      })
      .eq("id", existingAlert.id);

    if (updateAlertError) {
      throw new DatabasePersistenceError(
        `Failed to update duplicate alert: ${updateAlertError.message}`
      );
    }

    processDeviceMessage(message);
    return {
      accepted: true,
      type: "fall_detected",
      duplicate: true,
      fallReportId: dedupeKey,
    };
  }

  const resident = RESIDENT_BY_WEARABLE[message.deviceId];
  const { error: insertAlertError } = await supabase.from("alerts").insert({
    dedupe_key: dedupeKey,
    priority: "red",
    alert_type: "fall_detected",
    resident_id: resident.residentId,
    device_id: message.deviceId,
    description: "Possible fall detected - Staff verification required.",
    occurred_at: message.occurredAt,
    position_x: message.position.x,
    position_y: message.position.y,
    first_reported_at: message.time,
    last_reported_at: message.time,
    report_count: 1,
    acknowledged: false,
  });

  if (insertAlertError) {
    throw new DatabasePersistenceError(
      `Failed to insert fall alert: ${insertAlertError.message}`
    );
  }

  processDeviceMessage(message);
  return {
    accepted: true,
    type: "fall_detected",
    duplicate: false,
    fallReportId: dedupeKey,
  };
}

export async function handleFeedPayload(
  payload: unknown
): Promise<FeedHandleResult> {
  if (isHeartbeatObject(payload)) {
    const receivedAt = new Date().toISOString();
    try {
      if (isSupabaseConfigured()) {
        await persistHeartbeatToSupabase(receivedAt);
      }
      const result = processHeartbeat(receivedAt);
      return { ok: true, result };
    } catch (error) {
      return {
        ok: false,
        status: 503,
        error:
          error instanceof Error
            ? error.message
            : "Database persistence failed",
      };
    }
  }

  const parsed = incomingDeviceMessageSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: "Invalid device message payload",
      details: parsed.error.flatten(),
    };
  }

  try {
    if (isSupabaseConfigured()) {
      const result = await persistMessageToSupabase(parsed.data);
      return { ok: true, result };
    }
    const result = processDeviceMessage(parsed.data);
    return { ok: true, result };
  } catch (error) {
    return {
      ok: false,
      status: 503,
      error:
        error instanceof Error ? error.message : "Database persistence failed",
    };
  }
}

export async function loadCareHomeState(): Promise<{
  state: CareHomeState;
  storageMode: "supabase" | "memory";
}> {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return { state: getCareHomeState(), storageMode: "memory" };
  }

  const [healthRes, statesRes, alertsRes, eventsRes] = await Promise.all([
    supabase.from("feed_health").select("*").eq("id", 1).maybeSingle(),
    supabase.from("device_states").select("*"),
    supabase
      .from("alerts")
      .select("*")
      .order("occurred_at", { ascending: false })
      .limit(100),
    supabase
      .from("device_events")
      .select("*")
      .order("event_time", { ascending: false })
      .limit(100),
  ]);

  if (
    healthRes.error ||
    statesRes.error ||
    alertsRes.error ||
    eventsRes.error
  ) {
    throw new DatabasePersistenceError(
      healthRes.error?.message ??
        statesRes.error?.message ??
        alertsRes.error?.message ??
        eventsRes.error?.message ??
        "Failed to load dashboard state from Supabase"
    );
  }

  const residents = {} as Record<WearableId, ResidentPositionState>;
  for (const r of RESIDENTS) {
    residents[r.wearableId] = {
      residentId: r.residentId,
      residentName: r.name,
      assignedRoom: r.assignedRoom,
      deviceId: r.wearableId,
      position: null,
      updatedAt: null,
    };
  }

  const roomDevices = {} as Record<RoomDeviceId, RoomDeviceStatus>;
  for (const id of ROOM_DEVICE_IDS) {
    roomDevices[id] = {
      deviceId: id,
      room: getRoomFromDeviceId(id),
      state: null,
      updatedAt: null,
    };
  }

  for (const row of statesRes.data ?? []) {
    const deviceId = String(row.device_id);
    if (deviceId.startsWith("wearable-")) {
      const wearableId = deviceId as WearableId;
      if (residents[wearableId]) {
        residents[wearableId].position =
          row.position_x !== null && row.position_y !== null
            ? { x: Number(row.position_x), y: Number(row.position_y) }
            : null;
        residents[wearableId].updatedAt = row.updated_at ?? null;
      }
    } else if (deviceId in roomDevices) {
      const roomDeviceId = deviceId as RoomDeviceId;
      roomDevices[roomDeviceId].state =
        (row.state_value as RoomDeviceStateValue | null) ?? null;
      roomDevices[roomDeviceId].updatedAt = row.updated_at ?? null;
    }
  }

  const residentNameById: Record<string, string> = Object.fromEntries(
    RESIDENTS.map((r) => [r.residentId, r.name])
  );

  const possibleFalls: PossibleFallReport[] = (alertsRes.data ?? []).map(
    (row) => ({
      id: String(row.dedupe_key),
      deviceId: row.device_id as WearableId,
      residentId: row.resident_id as ResidentId,
      residentName:
        residentNameById[String(row.resident_id)] ?? String(row.resident_id),
      occurredAt: String(row.occurred_at),
      position: {
        x: Number(row.position_x ?? 0),
        y: Number(row.position_y ?? 0),
      },
      firstReportedAt: String(row.first_reported_at),
      lastReportedAt: String(row.last_reported_at),
      reportCount: Number(row.report_count ?? 1),
      confirmed: false,
      acknowledged: Boolean(row.acknowledged),
      acknowledgedAt: row.acknowledged_at ? String(row.acknowledged_at) : null,
      acknowledgedBy: row.acknowledged_by ? String(row.acknowledged_by) : null,
    })
  );

  const recentEvents = (eventsRes.data ?? []).map((row) => ({
    id: String(row.id),
    eventType: row.event_type as IncomingDeviceMessage["type"],
    deviceId: (row.device_id as DeviceId | null) ?? null,
    eventTime: String(row.event_time),
    payload: row.payload as IncomingDeviceMessage,
  }));

  // Derive pillbox open events chronologically from recent events
  const pillboxOpenEvents = [];
  const lastPillboxState: Partial<Record<PillboxDeviceId, string>> = {};
  const residentByPillbox: Record<PillboxDeviceId, ResidentId> = {
    "A-pillbox": "resident-01",
    "B-pillbox": "resident-02",
    "C-pillbox": "resident-03",
  };

  for (const ev of [...recentEvents].reverse()) {
    if (ev.payload.type === "state_change") {
      if (ev.payload.deviceId.endsWith("-pillbox")) {
        const id = ev.payload.deviceId as PillboxDeviceId;
        if (ev.payload.state === "open" && lastPillboxState[id] !== "open") {
          pillboxOpenEvents.push({
            id: `${id}::${ev.eventTime}`,
            residentId: residentByPillbox[id],
            deviceId: id,
            openedAt: ev.eventTime,
          });
        }
        lastPillboxState[id] = ev.payload.state;
      }
    } else if (ev.payload.type === "state_snapshot") {
      for (const reading of ev.payload.devices) {
        if ("state" in reading && reading.deviceId.endsWith("-pillbox")) {
          const id = reading.deviceId as PillboxDeviceId;
          if (reading.state === "open" && lastPillboxState[id] !== "open") {
            pillboxOpenEvents.push({
              id: `${id}::${ev.eventTime}`,
              residentId: residentByPillbox[id],
              deviceId: id,
              openedAt: ev.eventTime,
            });
          }
          lastPillboxState[id] = reading.state;
        }
      }
    }
  }

  return {
    storageMode: "supabase",
    state: {
      lastMessageAt: healthRes.data?.last_message_at ?? null,
      lastSnapshotAt: healthRes.data?.last_snapshot_at ?? null,
      lastHeartbeatAt: healthRes.data?.last_heartbeat_at ?? null,
      totalMessagesProcessed: Number(healthRes.data?.total_messages ?? 0),
      totalHeartbeats: Number(healthRes.data?.total_heartbeats ?? 0),
      residents,
      roomDevices,
      possibleFalls,
      pillboxOpenEvents,
      recentEvents,
    },
  };
}

export async function acknowledgeAlertById(
  alertDedupeKey: string,
  acknowledgedBy = "Care Staff"
): Promise<PossibleFallReport | null> {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("alerts")
      .update({
        acknowledged: true,
        acknowledged_at: now,
        acknowledged_by: acknowledgedBy,
      })
      .eq("dedupe_key", alertDedupeKey)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new DatabasePersistenceError(
        `Failed to acknowledge alert: ${error.message}`
      );
    }
    if (!data) return null;
  }

  return acknowledgeInMemoryFall(alertDedupeKey, acknowledgedBy);
}

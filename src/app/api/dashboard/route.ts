import { NextResponse } from "next/server";
import { loadCareHomeState } from "@/lib/device-feed/processor";
import { evaluateCareHomeStatus } from "@/lib/monitoring/status-engine";
import { getUkDateParts } from "@/lib/timezone/uk-time";

export async function GET() {
  try {
    const { state, storageMode } = await loadCareHomeState();
    const now = new Date();
    const nowMs = now.getTime();
    const lastActivityMs = Math.max(
      state.lastMessageAt ? Date.parse(state.lastMessageAt) : 0,
      state.lastHeartbeatAt ? Date.parse(state.lastHeartbeatAt) : 0
    );

    const connectionStatus =
      lastActivityMs === 0
        ? "waiting"
        : nowMs - lastActivityMs <= 20_000
          ? "connected"
          : "stale";

    const monitoring = evaluateCareHomeStatus(state, now);
    const ukNow = getUkDateParts(now);

    return NextResponse.json(
      {
        ...state,
        monitoring,
        ukTime: {
          date: ukNow.ukDateString,
          time: ukNow.ukTimeString,
          timezone: "Europe/London",
        },
        storageMode,
        connectionStatus,
        serverTimeUtc: now.toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load dashboard data",
      },
      { status: 503 }
    );
  }
}

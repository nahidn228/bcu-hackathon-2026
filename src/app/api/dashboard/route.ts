import { NextResponse } from "next/server";
import { loadCareHomeState } from "@/lib/device-feed/processor";

export async function GET() {
  try {
    const { state, storageMode } = await loadCareHomeState();
    const now = Date.now();
    const lastActivityMs = Math.max(
      state.lastMessageAt ? Date.parse(state.lastMessageAt) : 0,
      state.lastHeartbeatAt ? Date.parse(state.lastHeartbeatAt) : 0
    );

    const connectionStatus =
      lastActivityMs === 0
        ? "waiting"
        : now - lastActivityMs <= 20_000
          ? "connected"
          : "stale";

    return NextResponse.json(
      {
        ...state,
        storageMode,
        connectionStatus,
        serverTimeUtc: new Date(now).toISOString(),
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

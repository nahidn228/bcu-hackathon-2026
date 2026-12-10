import type { CareHomeState } from "@/types/devices";
import type { HomeStatusSummary } from "@/lib/monitoring/status-engine";

export interface DashboardResponse extends CareHomeState {
  monitoring: HomeStatusSummary;
  ukTime: {
    date: string;
    time: string;
    timezone: "Europe/London";
  };
  storageMode: "supabase" | "memory";
  connectionStatus: "connected" | "stale" | "waiting";
  serverTimeUtc: string;
}

"use client";

import { useCallback, useEffect, useState } from "react";
import type { DashboardResponse } from "@/types/dashboard";

const POLL_INTERVAL_MS = 2000;

async function requestDashboard(): Promise<DashboardResponse> {
  const response = await fetch("/api/dashboard", { cache: "no-store" });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(
      body.error ?? `Dashboard request failed (${response.status})`
    );
  }
  return (await response.json()) as DashboardResponse;
}

export function useDashboard() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      const json = await requestDashboard();
      setData(json);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch dashboard data"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const poll = async () => {
      try {
        const json = await requestDashboard();
        if (!cancelled) {
          setData(json);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to fetch dashboard data"
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void poll();
    const timer = setInterval(() => {
      void poll();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const acknowledgeAlert = useCallback(
    async (alertId: string, acknowledgedBy = "Care Staff") => {
      const response = await fetch(
        `/api/alerts/${encodeURIComponent(alertId)}/acknowledge`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ acknowledgedBy }),
        }
      );
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(body.error ?? "Failed to acknowledge alert");
      }
      await fetchDashboard();
    },
    [fetchDashboard]
  );

  return {
    data,
    error,
    isLoading,
    refresh: fetchDashboard,
    acknowledgeAlert,
  };
}

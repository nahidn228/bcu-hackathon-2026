"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DashboardResponse } from "@/types/dashboard";

const POLL_INTERVAL_MS = 2000;

async function requestDashboard(
  signal?: AbortSignal
): Promise<DashboardResponse> {
  const response = await fetch("/api/dashboard", {
    cache: "no-store",
    signal,
  });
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

export type EffectiveConnectionStatus =
  | "connected"
  | "waiting"
  | "stale"
  | "unavailable";

export function useDashboard() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const inFlightRef = useRef(false);

  const fetchDashboard = useCallback(async (signal?: AbortSignal) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    try {
      const json = await requestDashboard(signal);
      if (!signal?.aborted) {
        setData(json);
        setError(null);
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      if (!signal?.aborted) {
        setError(
          err instanceof Error ? err.message : "Failed to fetch dashboard data"
        );
      }
    } finally {
      inFlightRef.current = false;
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const poll = async () => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      try {
        const json = await requestDashboard(controller.signal);
        if (!controller.signal.aborted) {
          setData(json);
          setError(null);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch dashboard data"
          );
        }
      } finally {
        inFlightRef.current = false;
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void poll();

    const timer = setInterval(() => {
      void poll();
    }, POLL_INTERVAL_MS);

    return () => {
      controller.abort();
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
      inFlightRef.current = false;
      await fetchDashboard();
    },
    [fetchDashboard]
  );

  const effectiveConnectionStatus: EffectiveConnectionStatus = error
    ? "unavailable"
    : (data?.connectionStatus ?? "waiting");

  return {
    data,
    error,
    isLoading,
    effectiveConnectionStatus,
    refresh: () => fetchDashboard(),
    acknowledgeAlert,
  };
}

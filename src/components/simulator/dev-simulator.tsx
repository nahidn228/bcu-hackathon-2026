"use client";

import { useState } from "react";
import { FlaskConical } from "lucide-react";

function utcNow(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function DevSimulator({ onSent }: { onSent: () => Promise<void> }) {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const sendPayload = async (label: string, payload: unknown) => {
    setSending(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/device-feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        type?: string;
        duplicate?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setStatusMsg(`${label} failed (${res.status}): ${json.error ?? "Error"}`);
      } else {
        setStatusMsg(
          `Sent ${label} -> ${json.type}${json.duplicate ? " (deduplicated)" : ""}`
        );
        await onSent();
      }
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : "Failed to send simulated message"
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="rounded-xl border border-amber-300 bg-amber-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FlaskConical
            className="h-4 w-4 text-[#D97706]"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-[#92400E]">
            Development Simulator (Simulated Test Data Only)
          </h2>
        </div>
        {statusMsg ? (
          <span className="text-xs font-medium text-[#17324D]">
            {statusMsg}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <button
          type="button"
          disabled={sending}
          onClick={() =>
            void sendPayload("Snapshot", {
              type: "state_snapshot",
              time: utcNow(),
              devices: [
                { deviceId: "wearable-01", position: { x: 100, y: 150 } },
                { deviceId: "wearable-02", position: { x: 350, y: 60 } },
                { deviceId: "wearable-03", position: { x: 480, y: 245 } },
                { deviceId: "A-door", state: "closed" },
                { deviceId: "A-pillbox", state: "closed" },
                { deviceId: "A-kettle", state: "idle" },
                { deviceId: "A-bed", state: "unoccupied" },
                { deviceId: "B-door", state: "closed" },
                { deviceId: "B-pillbox", state: "closed" },
                { deviceId: "B-kettle", state: "heating" },
                { deviceId: "B-bed", state: "occupied" },
                { deviceId: "C-door", state: "open" },
                { deviceId: "C-pillbox", state: "open" },
                { deviceId: "C-kettle", state: "idle" },
                { deviceId: "C-bed", state: "unoccupied" },
              ],
            })
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-[#17324D] hover:bg-slate-50 disabled:opacity-50"
        >
          Send state_snapshot
        </button>

        <button
          type="button"
          disabled={sending}
          onClick={() =>
            void sendPayload("Door Open", {
              type: "state_change",
              time: utcNow(),
              deviceId: "B-door",
              state: "open",
            })
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-[#17324D] hover:bg-slate-50 disabled:opacity-50"
        >
          Send state_change (B-door open)
        </button>

        <button
          type="button"
          disabled={sending}
          onClick={() => {
            const fixedOccurredAt = "2026-12-10T10:00:08Z";
            void sendPayload("Possible Fall", {
              type: "fall_detected",
              time: utcNow(),
              deviceId: "wearable-01",
              occurredAt: fixedOccurredAt,
              position: { x: 115, y: 150 },
            });
          }}
          className="rounded-lg border border-red-300 bg-white px-3 py-1.5 font-medium text-[#991B1B] hover:bg-red-50 disabled:opacity-50"
        >
          Send fall_detected (wearable-01)
        </button>

        <button
          type="button"
          disabled={sending}
          onClick={() =>
            void sendPayload("Outside Bounds", {
              type: "state_snapshot",
              time: utcNow(),
              devices: [
                { deviceId: "wearable-02", position: { x: 615, y: 160 } },
              ],
            })
          }
          className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-medium text-[#92400E] hover:bg-amber-50 disabled:opacity-50"
        >
          Send Out-of-Bounds Position
        </button>

        <button
          type="button"
          disabled={sending}
          onClick={() => void sendPayload("Heartbeat", { type: "heartbeat" })}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-[#17324D] hover:bg-slate-50 disabled:opacity-50"
        >
          Send heartbeat
        </button>
      </div>
    </section>
  );
}

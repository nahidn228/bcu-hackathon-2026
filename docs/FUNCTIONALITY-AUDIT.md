# CareWatch — Functionality & Integration Audit (Phase 1)

**Audited Target:** `https://bcu-hackathon-2026.vercel.app/` and local repository (`src/`, `supabase/`, `.env`).

## 1. Live IoT Feed & Database Diagnosis

1. **Live Production State (`https://bcu-hackathon-2026.vercel.app/api/dashboard`):**
   - Returned `HTTP 200` with:
     - `storageMode: "memory"`
     - `connectionStatus: "waiting"`
     - `totalMessagesProcessed: 0`
     - `totalHeartbeats: 0`
2. **Root Causes Identified:**
   - **Env var naming mismatch in deployed commit (`39bb77b`):** Vercel's Supabase integration provisions `NEXT_PUBLIC_BCU_HACKATHON_SUPABASE_URL` and `BCU_HACKATHON_SUPABASE_SERVICE_ROLE_KEY`, whereas the deployed `src/lib/supabase/server.ts` only checked `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. (Fixed locally in working tree; not yet deployed to Vercel.)
   - **Supabase tables not created yet:** Querying `public.feed_health` and `public.residents` with `.env` credentials returns `PGRST205: Could not find the table 'public.feed_health' in the schema cache`. `supabase/migrations/0001_initial_schema.sql` must be executed in the Supabase SQL Editor.
   - **Serverless memory isolation:** While `storageMode` is `"memory"`, Vercel serverless functions for `/api/device-feed` and `/api/dashboard` do not share in-memory state across instances. Switching to Supabase PostgreSQL fixes persistence across all serverless invocations.
   - **Webhook registration:** Once deployed with Supabase tables created, `https://bcu-hackathon-2026.vercel.app/api/device-feed` must be registered on `https://bcu-coding-hackthon-2026.azurewebsites.net/participants`.

## 2. Feature-by-Feature Code Audit

| Feature / Route | Status | Findings |
|---|---|---|
| `POST /api/device-feed` | Working (needs DB tables + deploy) | Validates `state_snapshot`, `state_change`, `fall_detected` with strict Zod schema; handles `heartbeat` separately; deduplicates falls by `deviceId::occurredAt`. |
| `GET /api/dashboard` | Working (needs DB tables + deploy) | Computes UK time (`Europe/London`), medication schedules, floor-plan areas, and traffic-light status. Missing explicit `"unavailable"` connection state handling on client. |
| `POST /api/alerts/[id]/acknowledge` | Working | Updates `acknowledged`, `acknowledged_at`, `acknowledged_by` without deleting the original alert or event. |
| Polling (`src/hooks/use-dashboard.ts`) | Needs hardening | Uses `setInterval(2000)` without an in-flight guard (`isFetchingRef`), which can allow overlapping requests on slow connections. |
| `/residents` | Partial | Shows 3 resident cards, but lacks an individual resident detail panel with resident-filtered event history. |
| `/alerts` | Partial | Shows alert table + event history, but lacks priority/resident/type filters and acknowledgement confirmation. |
| `/medications` | Working | Evaluates `Europe/London` schedules accurately; can be enhanced with summary counts and normal-window display. |
| `/devices` | Partial | Lists all 15 devices, but lacks feed health summary and `Active` vs `Stale` vs `Awaiting` distinction. |
| Event History (`EventHistoryPanel`) | Partial | Filters by type and deviceId, but lacks expandable JSON payload inspection. |
| Root `.gitignore` & `AGENTS.md` | Modified locally | `.gitignore` has a trailing `.vercel` line; `pnpm-lock.yaml` / `pnpm-workspace.yaml` exist locally. Keep `npm` / `pnpm` scripts consistent. |

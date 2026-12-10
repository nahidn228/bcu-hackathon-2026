# CareWatch — Care Home Monitoring Dashboard

**BCU Programming Competition Hackathon 2026 — Stage 1**

CareWatch is a real-time IoT care-home monitoring web application built with Next.js App Router, TypeScript, Tailwind CSS, Zod, and Supabase PostgreSQL. It ingests live wearable and room-sensor messages, visualizes resident positions on an interactive `600 × 330` SVG floor plan, evaluates UK-time (`Europe/London`) medication schedules, and surfaces green/amber/red traffic-light indicators for care staff.

## Public Deployed URL

- **Status:** Pending external Vercel + Supabase deployment (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for setup and webhook registration).
- **Webhook Endpoint:** `POST /api/device-feed`

## Key Features

- **Live IoT Feed Ingestion (`POST /api/device-feed`)**: Strict Zod validation for `state_snapshot`, `state_change`, and `fall_detected`, plus separate `heartbeat` connection-health tracking.
- **Possible-Fall Deduplication**: Deduplicates repeated `fall_detected` copies using `deviceId + occurredAt`, preserves original `occurredAt` and `position`, never treats a possible fall as confirmed, and supports staff acknowledgement without deleting the original event.
- **Interactive SVG Floor Plan (`600 × 330`)**: Exact coordinates for Rooms A/B/C, Corridor, Lounge, doors/openings, beds, kettle counters, chairs, sofa, TV, and lounge table, with live resident markers and out-of-bounds detection.
- **UK Medication & Routine Engine**: Evaluates `Europe/London` schedules (DST-aware) against pillbox opening transitions (`±15m` normal window = green, approaching or within `+60m` = amber, `>60m` = red), never counting one opening as multiple doses.
- **Centralized Traffic-Light Status Engine**: Separates urgent alerts (red), attention states (amber), and normal observations (green), while displaying contextual room-device states (door, bed, kettle, pillbox) without false danger labels.
- **Multi-View Dashboard**: Overview (`/`), Residents (`/residents`), Alerts (`/alerts`), Medications (`/medications`), Devices (`/devices`), Event History, and a clearly labeled Development Simulator (`NODE_ENV === "development"`).

## Technology Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Lucide React
- **Backend & Validation:** Next.js Route Handlers, Zod
- **Database:** Supabase PostgreSQL (`@supabase/supabase-js` server-side only)
- **Testing:** Vitest
- **Deployment:** Vercel + Supabase

## Architecture & Database

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [supabase/migrations/0001_initial_schema.sql](supabase/migrations/0001_initial_schema.sql).

## Local Development

```bash
npm install
cp .env.example .env.local   # Optional for local in-memory mode; required for Supabase persistence
npm run dev
```

Open `http://localhost:3000`. In development (`NODE_ENV=development`), a clearly labeled **Development Simulator** panel is available on `/` to send test `state_snapshot`, `state_change`, `fall_detected`, out-of-bounds, and `heartbeat` payloads to `POST /api/device-feed`.

## Testing & Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Deployment

Follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) to configure Supabase, run `supabase/migrations/0001_initial_schema.sql`, deploy to Vercel, and register `/api/device-feed` on the competition participant setup page.

## AI Tools & Model Disclosure

- **IDE / Agent:** Google Antigravity
- **Model:** Gemini 4 Hydrogen (Medium) — manually selected by the user.

## Key Technical Decisions

1. **Strict Zod Schema & Separate Heartbeat Handling (`8d8a4c0`)**: Implemented `incomingDeviceMessageSchema` in `src/lib/care-home/schema.ts` to match the exact JSON Schema in `docs/STAGE-1-BRIEF.md` (including `Z`-suffixed UTC timestamps and `additionalProperties: false`), while handling `heartbeat` separately in `src/lib/device-feed/processor.ts` so connection checks never pollute device event logs.
2. **Fall Deduplication & Non-Confirmation (`8d8a4c0`, `07ceccb`)**: Deduplicated `fall_detected` alerts by `deviceId::occurredAt` in both PostgreSQL (`alerts.dedupe_key`) and in-memory store, keeping `confirmed: false` and displaying `"Possible fall detected - Staff verification required."` without overwriting live wearable snapshot positions.
3. **DST-Aware UK Medication & Transition-Only Pillbox Tracking (`07ceccb`, `bef8b4a`)**: Implemented `ukLocalTimeToUtc` in `src/lib/timezone/uk-time.ts` using `Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London" })` and tracked pillbox `open` transitions so repeated 5-second snapshots never double-count a single dose (verified in `src/lib/monitoring/__tests__/monitoring.test.ts`).

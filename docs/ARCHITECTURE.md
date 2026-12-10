# CareWatch — System Architecture

## Data Flow

```text
IoT Device Feed (HTTP POST, UTC)
  └── POST /api/device-feed
        ├── heartbeat -> updates feed_health (not stored as device_events)
        └── state_snapshot | state_change | fall_detected
              ├── Zod validation (src/lib/care-home/schema.ts)
              ├── Event processing & fall deduplication (deviceId + occurredAt)
              └── Supabase PostgreSQL (or in-memory fallback when unconfigured)
                    └── GET /api/dashboard (polled every 2s by UI)
                          ├── UK timezone & medication evaluation (Europe/London)
                          ├── Floor-plan area detection (600x330)
                          └── Centralized traffic-light status engine
```

## Database Schema (`supabase/migrations/0001_initial_schema.sql`)

- `residents`: Static profiles for `resident-01`, `resident-02`, and `resident-03`.
- `device_states`: Latest reading/position per `device_id` (3 wearables + 12 room sensors).
- `device_events`: Chronological append-only log of validated device messages with UTC timestamps and raw JSONB payloads.
- `alerts`: Deduplicated possible-fall alerts keyed by `deviceId::occurredAt`, preserving `occurred_at`, `position_x`, `position_y`, `report_count`, and staff `acknowledged` metadata.
- `medication_doses`: Schema table for scheduled medication dose tracking.
- `feed_health`: Singleton row (`id = 1`) tracking `last_message_at`, `last_snapshot_at`, `last_heartbeat_at`, and message/heartbeat counts.

## Traffic-Light Status Rules (`src/lib/monitoring/status-engine.ts`)

- **RED**: Unacknowledged `fall_detected` report (`"Possible fall detected - Staff verification required."`) or medication dose overdue (> 60 minutes past scheduled UK time).
- **AMBER**: Medication approaching or late within the 60-minute window, or resident wearable coordinates outside the `600 × 330` floor boundary.
- **GREEN**: No red or amber conditions triggered. Green is observational only and does not imply medical assessment or guaranteed safety.
- **Contextual Room Devices**: Open doors, occupied beds, and heating kettles are displayed as contextual states and are never automatically flagged as dangerous.

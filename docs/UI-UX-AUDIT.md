# CareWatch — UI/UX Audit (Phase 1)

**Audited Target:** `https://bcu-hackathon-2026.vercel.app/` and local Next.js source (`src/`).  
**Inspection Method:** Source code inspection of all routes, layout, and components, plus live API inspection (`GET /api/dashboard`). *(Note: Live Chrome DevTools screenshot inspection was unavailable because Chrome remote debugging `DevToolsActivePort` was not active on this host.)*

## 1. Visual & Layout Findings

| Area | Current State | Gap / Improvement Needed |
|---|---|---|
| Navigation Shell (`src/components/layout/app-shell.tsx`) | Top horizontal navbar only; wraps on narrow screens. | Upgrade to a clean, responsive **sidebar navigation** on desktop (`lg:`) with mobile slide-over/compact header, active route states, CareWatch identity, UK clock, feed status badge, and last update timestamp. |
| Overview KPIs (`src/app/page.tsx`) | Shows 5 cards (`Home Status`, `Total Residents`, `Active Alerts`, `Overdue Medications`, `Last Feed Update`); exposes internal `"Memory"`/`"PostgreSQL"` label on the home status card. | Replace internal storage label with **Connected Devices (`X/15`)** and **Medication Status** summary; keep storage diagnostics in `/devices`. |
| Overview Information Hierarchy | Linear vertical stack; floor plan is large and pushes Resident Cards and Alerts far down. | Pair **Live Floor Plan** alongside **Recent Alerts** and **Recent Device Activity** in a balanced responsive grid, with **Resident Overview** immediately visible. |
| Floor Plan (`src/components/floor-plan/care-home-floor-plan.tsx`) | Accurate `600 × 330` coordinates, but doors lack labels/clear open-vs-closed affordance, outside exit is unlabeled, and clicking a marker only shows a small footer strip. | Add door state indicators/labels, `"Exit"` label on corridor-to-outside opening, hover `<title>` tooltips, and a richer selected-resident detail bar with direct link to `/residents`. |
| Alert Centre (`src/components/alerts/alert-centre.tsx`) | Displays table of `possibleFalls` with Acknowledge button; no filters and no confirmation before acknowledging. | Add filters for **priority**, **resident**, and **alert type**, plus an inline confirmation step before acknowledging a red alert. |
| Resident Cards (`src/components/residents/resident-card.tsx`) | Static cards showing room states and doses; cannot inspect resident-specific event history. | Add expandable/selectable **Resident Details** view on `/residents` showing device readings, medication schedule, and resident-specific event history. |
| Devices Page (`src/components/devices/device-status-panel.tsx`) | Lists 15 devices with last-updated timestamp, but does not distinguish missing readings from stale/disconnected devices or show feed health metrics. | Add **Feed & Device Health** summary (connection status, total messages, total heartbeats, last heartbeat/snapshot, storage mode) and per-device status badges (`Active` / `Stale` / `Awaiting reading`). |
| Medications Page (`src/components/medications/medication-panel.tsx`) | Lists doses per resident, but doesn't show the normal window (`±15m`) or summary counts. | Show normal window times, summary counts (on-time, approaching/late, overdue), and clear UK timezone context. |
| Empty & Loading States | Basic pulse boxes on load; generic empty messages. | Use structured loading skeletons and informative empty states explaining when the app is awaiting the first IoT feed message. |

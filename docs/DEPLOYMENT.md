# CareWatch — Deployment Guide

## 1. Required Tools & Accounts

- GitHub account (with repository access; if private, add `54sun` as a collaborator)
- Supabase account & project (PostgreSQL)
- Vercel account (connected to GitHub)
- Node.js 20+ (tested on Node v24.16.0)

## 2. Configure Supabase & Run Migrations

1. Create a new Supabase project.
2. Open the **SQL Editor** in your Supabase dashboard.
3. Paste and run the contents of `supabase/migrations/0001_initial_schema.sql`.
4. Verify that the `residents` table is seeded with `resident-01`, `resident-02`, and `resident-03`, and `feed_health` has row `id = 1`.
5. From **Project Settings -> API**, copy:
   - **Project URL** -> `NEXT_PUBLIC_SUPABASE_URL`
   - **service_role** secret key -> `SUPABASE_SERVICE_ROLE_KEY`

## 3. Environment Variables

Create `.env.local` for local development (never commit `.env.local`):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
```

> Note: `SUPABASE_SERVICE_ROLE_KEY` is only read in `src/lib/supabase/server.ts` on the server and is never exposed to the browser.

## 4. Deploy to Vercel

1. Import the GitHub repository in Vercel.
2. Framework preset: **Next.js** (`vercel.json` is included).
3. Add environment variables in **Vercel -> Project Settings -> Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy and note your public production URL (e.g., `https://carewatch-bcu.vercel.app`).

## 5. Register the IoT Receiving Address

1. Visit the competition participant setup page: `https://bcu-coding-hackthon-2026.azurewebsites.net/participants`.
2. Register your public webhook endpoint:
   `https://<your-deployed-domain>/api/device-feed`

## 6. Verify the Live Feed

1. Send a test `heartbeat` or `state_snapshot` via `curl`:

```bash
curl -X POST https://<your-deployed-domain>/api/device-feed \
  -H "Content-Type: application/json" \
  -d '{"type":"heartbeat"}'
```

2. Check `GET https://<your-deployed-domain>/api/dashboard` — verify `storageMode: "supabase"` and `connectionStatus: "connected"`.
3. Open the web dashboard and confirm live updates appear within 2 seconds.

## 7. Troubleshooting

- **`storageMode` shows `"memory"` instead of `"supabase"`**: `NEXT_PUBLIC_SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` is missing in Vercel environment variables. Redeploy after adding them.
- **HTTP `503` from `/api/device-feed` or `/api/dashboard`**: Verify `0001_initial_schema.sql` was executed in Supabase and that the `service_role` key is correct.
- **HTTP `400` from `/api/device-feed`**: Incoming JSON failed strict Zod validation against `STAGE-1-BRIEF.md` (check UTC `Z` timestamps and exact device IDs).

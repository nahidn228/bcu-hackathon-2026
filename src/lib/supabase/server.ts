import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function getSupabaseCredentials(): {
  url: string | undefined;
  serviceKey: string | undefined;
} {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    process.env.NEXT_PUBLIC_BCU_HACKATHON_SUPABASE_URL;

  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.BCU_HACKATHON_SUPABASE_SERVICE_ROLE_KEY ??
    process.env.BCU_HACKATHON_SUPABASE_SECRET_KEY;

  return { url, serviceKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, serviceKey } = getSupabaseCredentials();
  return Boolean(url && serviceKey);
}

/**
 * Server-side Supabase client using the service role key.
 * Never import this file in client components.
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  const { url, serviceKey } = getSupabaseCredentials();

  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

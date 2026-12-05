import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { supabasePublicEnv } from "./env";

/**
 * Supabase client with the secret key. It bypasses Row Level Security, so it is for trusted
 * server code only: invites, password reset links, the email module and scheduled jobs.
 * "server-only" makes the build fail if this file is ever imported into browser code.
 */
export function createAdminClient() {
  const { url } = supabasePublicEnv();
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("SUPABASE_SECRET_KEY is not set. Add it to .env.local (see .env.example).");
  }
  return createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

// Admin Supabase client for one-off scripts run from the terminal (npm run create-manager).
// The app's own admin client (src/lib/supabase/admin.ts) is marked "server-only" so it can only
// load inside Next.js; scripts build their own here with the same settings.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/database.types";

export function scriptAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local first.");
    process.exit(1);
  }
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export type ScriptAdminClient = ReturnType<typeof scriptAdminClient>;

/** Finds an auth user by email (the admin API has no direct lookup, so page through the list). */
export async function findUserByEmail(admin: ScriptAdminClient, email: string) {
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const match = data.users.find((u) => u.email?.toLowerCase() === email);
    if (match) return match;
    if (data.users.length < 200) return null;
  }
  return null;
}

/** {APP_URL}/auth/confirm?token_hash=…&type=…&next=/auth/set-password */
export function confirmLink(hashedToken: string, type: "invite" | "recovery"): string {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  const params = new URLSearchParams({ token_hash: hashedToken, type, next: "/auth/set-password" });
  return `${base}/auth/confirm?${params.toString()}`;
}

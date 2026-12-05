import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

export type AppRole = Database["public"]["Enums"]["app_role"];

export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
}

/** Where each role lands after signing in. */
export function homeFor(role: AppRole): string {
  return role === "manager" ? "/" : "/me";
}

/**
 * The signed-in user, with their role read from the profiles table (the source of truth).
 * Returns null when nobody is signed in. Cached for the length of one request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Supabase not configured yet (no keys in .env.local): nobody can be signed in.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role")
    .eq("id", userId)
    .maybeSingle();
  if (!profile) return null;

  return { id: profile.id, email: profile.email, fullName: profile.full_name, role: profile.role };
});

/** For manager layouts and actions: employees go to /me, signed-out visitors to /login. */
export async function requireManager(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "manager") redirect("/me");
  return user;
}

/** For employee layouts and actions: managers go to the Overview, signed-out visitors to /login. */
export async function requireEmployee(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "employee") redirect("/");
  return user;
}

/** First name for greetings: "Ayesha" from "Ayesha Khan". Falls back to the email name. */
export function firstName(user: Pick<CurrentUser, "fullName" | "email">): string {
  const name = user.fullName.trim().split(/\s+/)[0];
  return name || user.email.split("@")[0];
}

/** Only allow redirects to paths inside this app ("/staff"), never to another site ("//evil.com"). */
export function safeNextPath(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

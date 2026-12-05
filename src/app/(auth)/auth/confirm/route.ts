import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNextPath } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_TYPES: EmailOtpType[] = ["invite", "recovery", "signup", "magiclink", "email", "email_change"];

/**
 * Invite and reset emails link here: /auth/confirm?token_hash=…&type=…&next=/auth/set-password.
 * Checking the one-time token signs the person in (it sets the session cookies), then we send
 * them on to `next`. A used or expired token goes back to the sign-in page with a notice.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(searchParams.get("next"), "/auth/set-password");

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
      if (!error) return NextResponse.redirect(new URL(next, request.url));
    } catch {
      // Falls through to the "link expired" notice below.
    }
  }

  return NextResponse.redirect(new URL("/login?error=link", request.url));
}

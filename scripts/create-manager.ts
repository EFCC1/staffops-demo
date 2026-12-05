// Creates (or re-invites) a manager account and prints a one-time link to choose a password.
//
//   npm run create-manager -- you@example.com "Your Name"
//
// New address: an invite link. Existing account: it is made a manager and gets a reset link.
// The link works once and expires after the "Email OTP expiry" set in Supabase.
import { confirmLink, findUserByEmail, scriptAdminClient } from "./lib/admin-client";

async function main() {
  const [rawEmail, ...nameParts] = process.argv.slice(2);
  const email = rawEmail?.trim().toLowerCase();
  const fullName = nameParts.join(" ").trim();
  if (!email || !email.includes("@") || !fullName) {
    console.error('Usage: npm run create-manager -- you@example.com "Your Name"');
    process.exit(1);
  }

  const admin = scriptAdminClient();
  const existing = await findUserByEmail(admin, email);

  let userId: string;
  let link: string;

  if (existing) {
    userId = existing.id;
    const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
    if (error || !data.properties?.hashed_token) throw error ?? new Error("No link returned.");
    link = confirmLink(data.properties.hashed_token, "recovery");
  } else {
    const { data, error } = await admin.auth.admin.generateLink({ type: "invite", email, options: { data: { full_name: fullName } } });
    if (error || !data.properties?.hashed_token || !data.user) throw error ?? new Error("No link returned.");
    userId = data.user.id;
    link = confirmLink(data.properties.hashed_token, "invite");
  }

  // generateLink cannot set app_metadata, so set the role afterwards (the sign-in token carries it).
  const { error: metaError } = await admin.auth.admin.updateUserById(userId, { app_metadata: { role: "manager", full_name: fullName } });
  if (metaError) throw metaError;

  // The profile row is the source of truth for the role inside the app.
  const { error: profileError } = await admin.from("profiles").update({ role: "manager", full_name: fullName }).eq("id", userId);
  if (profileError) throw profileError;

  console.log(`\n${existing ? "Updated" : "Created"} manager account for ${email}.`);
  console.log("Open this link to choose a password (it works once):\n");
  console.log(link);
  console.log("");
}

main().catch((err) => {
  console.error("Could not create the manager:", err instanceof Error ? err.message : err);
  process.exit(1);
});

// Creates the two demo accounts used by the "View demo as …" buttons on the sign-in page.
// Safe to run again: existing accounts get their password and role reset.
//
//   npm run create-demo-users
//
// Passwords come from DEMO_MANAGER_PASSWORD and DEMO_EMPLOYEE_PASSWORD in .env.local.
// The demo employee is linked to a sample staff record when Phase 3 seeds the data.
import { findUserByEmail, scriptAdminClient } from "./lib/admin-client";

const ACCOUNTS = [
  { email: "demo.manager@staffops.demo", fullName: "Demo Manager", role: "manager", passwordVar: "DEMO_MANAGER_PASSWORD" },
  { email: "demo.employee@staffops.demo", fullName: "Demo Employee", role: "employee", passwordVar: "DEMO_EMPLOYEE_PASSWORD" },
] as const;

async function main() {
  const admin = scriptAdminClient();

  for (const account of ACCOUNTS) {
    const password = process.env[account.passwordVar];
    if (!password) throw new Error(`${account.passwordVar} is not set in .env.local.`);

    const appMetadata = { role: account.role, full_name: account.fullName };
    const existing = await findUserByEmail(admin, account.email);
    let userId: string;

    if (existing) {
      const { error } = await admin.auth.admin.updateUserById(existing.id, { password, email_confirm: true, app_metadata: appMetadata });
      if (error) throw error;
      userId = existing.id;
    } else {
      const { data, error } = await admin.auth.admin.createUser({
        email: account.email,
        password,
        email_confirm: true,
        app_metadata: appMetadata,
        user_metadata: { full_name: account.fullName },
      });
      if (error || !data.user) throw error ?? new Error("No user returned.");
      userId = data.user.id;
    }

    const { error: profileError } = await admin.from("profiles").update({ role: account.role, full_name: account.fullName }).eq("id", userId);
    if (profileError) throw profileError;

    console.log(`${existing ? "Updated" : "Created"} ${account.email} (${account.role}).`);
  }
}

main().catch((err) => {
  console.error("Could not create the demo accounts:", err instanceof Error ? err.message : err);
  process.exit(1);
});

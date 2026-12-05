// Reads the Supabase settings from the environment, with an error that says exactly what is missing.

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`${name} is not set. Add it to .env.local (see .env.example).`);
  }
  return value;
}

/** Public values: safe in the browser. */
export function supabasePublicEnv() {
  return {
    url: required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
    publishableKey: required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  };
}

/** The base address of this app, used to build links in emails. No trailing slash. */
export function appUrl(): string {
  return required("APP_URL", process.env.APP_URL).replace(/\/+$/, "");
}

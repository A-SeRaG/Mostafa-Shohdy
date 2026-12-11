// Read env vars lazily so `next build` works without secrets; fail loudly when one is used but missing.
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const env = {
  supabaseUrl: () =>
    required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: () =>
    required(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
  supabaseServiceRoleKey: () =>
    required(
      "SUPABASE_SERVICE_ROLE_KEY",
      process.env.SUPABASE_SERVICE_ROLE_KEY,
    ),
  appUrl: () => required("APP_URL", process.env.APP_URL),
  paymob: {
    secretKey: () =>
      required("PAYMOB_SECRET_KEY", process.env.PAYMOB_SECRET_KEY),
    publicKey: () =>
      required("PAYMOB_PUBLIC_KEY", process.env.PAYMOB_PUBLIC_KEY),
    integrationId: () =>
      Number(
        required("PAYMOB_INTEGRATION_ID", process.env.PAYMOB_INTEGRATION_ID),
      ),
    hmacSecret: () =>
      required("PAYMOB_HMAC_SECRET", process.env.PAYMOB_HMAC_SECRET),
    baseUrl: () => process.env.PAYMOB_BASE_URL ?? "https://accept.paymob.com",
  },
};

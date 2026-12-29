export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

export function isEmailConfigured(): boolean {
  return isResendConfigured() || isSmtpConfigured();
}

export function getSystemMode() {
  return {
    database: isSupabaseConfigured() ? ("supabase" as const) : ("demo-file" as const),
    email: isResendConfigured()
      ? ("resend" as const)
      : isSmtpConfigured()
      ? ("smtp" as const)
      : ("unconfigured" as const),
    analytics: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
    turnstile: Boolean(
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY
    ),
  };
}

export function getSessionSecret(): string {
  return (
    process.env.APP_SESSION_SECRET ||
    "ref2027-local-dev-session-secret-change-in-production"
  );
}

export function getQrSecret(): string {
  return (
    process.env.QR_TOKEN_SECRET ||
    "ref2027-local-dev-qr-secret-change-in-production"
  );
}

export function getDemoAdminCredentials() {
  return {
    email: (process.env.DEMO_ADMIN_EMAIL || "admin@ref2027.local").toLowerCase(),
    password: process.env.DEMO_ADMIN_PASSWORD || "Ref2027@AdminDemo!",
  };
}

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
}

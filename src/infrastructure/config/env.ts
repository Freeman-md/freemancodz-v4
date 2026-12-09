import "server-only";
import { verifyPortfolioTarget } from "./portfolio-database";

function requireEnv(name: string, { trim = false } = {}) {
  const value = process.env[name];

  if (!value?.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return trim ? value.trim() : value;
}

export function getDatabaseUrl() {
  if (process.env.VERCEL_ENV === "preview") {
    return verifyPortfolioTarget("development", process.env, {}).connection;
  }

  return requireEnv("DATABASE_URL");
}

export function getNotificationOwnerEmail() {
  return (process.env.ADMIN_EMAIL || "freemanmadudili@gmail.com").trim().toLowerCase();
}

export function getResendConfig() {
  return {
    apiKey: requireEnv("RESEND_API_KEY", { trim: true }),
    fromEmail: requireEnv("RESEND_FROM_EMAIL", { trim: true }),
  };
}

export function getAirtableToken() {
  return requireEnv("AIRTABLE_TOKEN", { trim: true });
}

export function getGoogleCalendarConfig() {
  return {
    clientId: requireEnv("GOOGLE_CLIENT_ID", { trim: true }),
    clientSecret: requireEnv("GOOGLE_CLIENT_SECRET", { trim: true }),
    refreshToken: requireEnv("GOOGLE_REFRESH_TOKEN", { trim: true }),
    calendarId: requireEnv("GOOGLE_CALENDAR_ID", { trim: true }),
  };
}

export function getBlobReadWriteToken() {
  return requireEnv("BLOB_READ_WRITE_TOKEN", { trim: true });
}

export function getRateLimitHmacSecret() {
  return requireEnv("RATE_LIMIT_HMAC_SECRET");
}

export function isVercelRuntime() {
  return process.env.VERCEL === "1";
}

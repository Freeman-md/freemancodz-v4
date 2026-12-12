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

export function getShoppingAssistantPrice(configured = process.env.SHOPPING_ASSISTANT_PRICE_PENCE) {
  const value = configured?.trim() || "500";

  const amount = Number(value);

  return /^\d+$/.test(value) && (amount === 0 || (amount >= 30 && amount <= 100_000))
    ? amount
    : null;
}

export function isBrandedWalkthroughEmailEnabled() {
  return process.env.SHOPPING_ASSISTANT_BRANDED_EMAILS === "true";
}

export function getStripeConfig() {
  const apiKey = process.env.STRIPE_SECRET_KEY?.trim();

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  const requiredMode = process.env.VERCEL_ENV === "production" ? "live" : "test";

  if (
    !apiKey ||
    !new RegExp(`^(?:sk|rk)_${requiredMode}_`).test(apiKey) ||
    !webhookSecret?.startsWith("whsec_")
  ) {
    return null;
  }

  return { apiKey, webhookSecret, live: requiredMode === "live" };
}

function getShoppingAssistantCalendarId() {
  const id = process.env.SHOPPING_ASSISTANT_TEST_CALENDAR_ID?.trim().toLowerCase();

  const defaultId = process.env.GOOGLE_CALENDAR_ID?.trim().toLowerCase();

  return defaultId && defaultId !== "primary" && id && id !== "primary" && id !== defaultId
    ? id
    : null;
}

export function getShoppingAssistantCalendarConfig() {
  const config = getGoogleCalendarConfig();

  if (process.env.VERCEL_ENV !== "preview") {
    return config;
  }

  const calendarId = getShoppingAssistantCalendarId();

  if (!calendarId) {
    throw new Error("Shopping Assistant preview requires a separate Calendar.");
  }

  return { ...config, calendarId };
}

export function isShoppingBookingReady(amount: number | null) {
  if (amount === null) {
    return false;
  }

  if (process.env.VERCEL_ENV === "preview" && !getShoppingAssistantCalendarId()) {
    return false;
  }

  if (amount > 0 && isBrandedWalkthroughEmailEnabled()) {
    if (!process.env.RESEND_API_KEY?.trim() || !process.env.RESEND_FROM_EMAIL?.trim()) {
      return false;
    }
  }

  return amount === 0 || getStripeConfig() !== null;
}

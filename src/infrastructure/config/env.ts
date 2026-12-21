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
  const calendarId = requireEnv("GOOGLE_CALENDAR_ID", { trim: true });

  if (process.env.VERCEL_ENV !== "production" && calendarId.toLowerCase() === "primary") {
    throw new Error("Set an explicit sandbox GOOGLE_CALENDAR_ID outside production.");
  }

  return {
    clientId: requireEnv("GOOGLE_CLIENT_ID", { trim: true }),
    clientSecret: requireEnv("GOOGLE_CLIENT_SECRET", { trim: true }),
    refreshToken: requireEnv("GOOGLE_REFRESH_TOKEN", { trim: true }),
    calendarId,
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

export function getLocalAssessmentOrigin() {
  return getStripeConfig()?.live === false ? getLocalWorkflowReviewOrigin() : null;
}

export function getLocalWorkflowReviewOrigin() {
  if (process.env.NODE_ENV !== "development" || isVercelRuntime() || process.env.VERCEL_ENV) {
    return null;
  }

  const value = process.env.LOCAL_ASSESSMENT_ORIGIN;

  const origin = value && URL.parse(value);

  if (
    !origin ||
    origin.origin !== value ||
    origin.protocol !== "https:" ||
    origin.hostname !== "127.0.0.1" ||
    Number(origin.port) < 1
  ) {
    return null;
  }

  return origin;
}

export function isWorkflowReviewReady() {
  try {
    getGoogleCalendarConfig();
    getRateLimitHmacSecret();
    getDatabaseUrl();

    return isVercelRuntime() || Boolean(getLocalWorkflowReviewOrigin());
  } catch {
    return false;
  }
}

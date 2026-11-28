import "server-only";

import { GOOGLE_TOKEN_URL, REQUEST_TIMEOUT_MS, TOKEN_EXPIRY_BUFFER_MS } from "../constants";
import { tokenSchema } from "../schema";
import type { GoogleCalendarConfig } from "../types";

export function createCalendarOAuth(getConfig: () => GoogleCalendarConfig, request: typeof fetch) {
  let accessToken: { value: string; expiresAt: number } | undefined;

  return {
    async getAccessToken() {
      if (accessToken && accessToken.expiresAt > Date.now()) {
        return accessToken.value;
      }

      const { clientId, clientSecret, refreshToken } = getConfig();

      const response = await request(GOOGLE_TOKEN_URL, {
        method: "POST",
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          refresh_token: refreshToken,
          grant_type: "refresh_token",
        }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        throw new Error("Google Calendar authorization failed.");
      }

      const token = tokenSchema.parse(await response.json());

      accessToken = {
        value: token.access_token,
        expiresAt: Date.now() + token.expires_in * 1_000 - TOKEN_EXPIRY_BUFFER_MS,
      };

      return token.access_token;
    },

    invalidateAccessToken() {
      accessToken = undefined;
    },
  };
}

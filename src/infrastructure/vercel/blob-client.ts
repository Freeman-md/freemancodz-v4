import "server-only";

import { head, issueSignedToken, presignUrl } from "@vercel/blob";

const PLAYBACK_LIFETIME_MS = 30 * 60 * 1_000;

export class VercelBlobClient {
  constructor(private readonly getToken: () => string) {}

  async readUrl(pathname: string) {
    const token = this.getToken();

    const abortSignal = AbortSignal.timeout(4_000);

    await head(pathname, { token, abortSignal });

    const validUntil = Date.now() + PLAYBACK_LIFETIME_MS;

    const signingToken = await issueSignedToken({
      pathname,
      operations: ["get"],
      validUntil,
      token,
      abortSignal,
    });

    const { presignedUrl } = await presignUrl(signingToken, {
      pathname,
      operation: "get",
      access: "private",
      useCache: false,
      validUntil,
    });

    return presignedUrl;
  }
}

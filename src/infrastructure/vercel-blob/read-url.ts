import "server-only";

import { issueSignedToken, presignUrl } from "@vercel/blob";
import { getBlobReadWriteToken } from "@/infrastructure/config/env";

const playbackLifetimeMs = 30 * 60 * 1_000;

export async function createPrivateBlobReadUrl(pathname: string) {
  const validUntil = Date.now() + playbackLifetimeMs;

  const signingToken = await issueSignedToken({
    pathname,
    operations: ["get"],
    validUntil,
    token: getBlobReadWriteToken(),
  });

  const { presignedUrl } = await presignUrl(signingToken, {
    pathname,
    operation: "get",
    access: "private",
    validUntil,
  });

  return presignedUrl;
}

import "server-only";

import { isIP } from "node:net";

export function publicBookingIdentity(
  headers: Pick<Headers, "get">,
  onVercel: boolean,
  localOrigin: URL | null = null,
) {
  const host = headers.get("host");

  const origin = headers.get("origin");

  if (!onVercel) {
    return localOrigin && host === localOrigin.host && origin === localOrigin.origin
      ? { origin, ip: localOrigin.hostname }
      : null;
  }

  if (!host || origin !== `https://${host}`) {
    return null;
  }

  const parsed = URL.parse(origin);

  if (!parsed || parsed.origin !== origin) {
    return null;
  }

  const ip = headers.get("x-vercel-forwarded-for");

  if (!ip) {
    return null;
  }

  switch (isIP(ip)) {
    case 4:
      return { origin, ip };
    case 6: {
      const host = URL.parse(`http://[${ip}]`)?.hostname;

      return host ? { origin, ip: host } : null;
    }

    default:
      return null;
  }
}

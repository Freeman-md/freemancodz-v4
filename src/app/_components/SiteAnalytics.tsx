"use client";

import { useSyncExternalStore } from "react";
import { Analytics, type BeforeSend } from "@vercel/analytics/next";

const subscribe = () => () => {};

const clientSnapshot = () => true;

const serverSnapshot = () => false;

const excludePrivateVisits: BeforeSend = (event) => {
  const { pathname, searchParams } = new URL(event.url, window.location.origin);

  if (
    pathname.replace(/\/$/, "") === "/services/shopping-assistant" &&
    searchParams.has("session_id")
  ) {
    return null;
  }

  return pathname.replace(/\/$/, "") === "/workflows/study-abroad" ? null : event;
};

export function SiteAnalytics() {
  // Analytics reads search params that are unavailable in Next's 404 render.
  const mounted = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);

  return mounted ? <Analytics beforeSend={excludePrivateVisits} /> : null;
}

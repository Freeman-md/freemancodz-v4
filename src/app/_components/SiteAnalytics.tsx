"use client";

import { useSyncExternalStore } from "react";
import { Analytics, type BeforeSend } from "@vercel/analytics/next";
import {
  LEGACY_SHOPPING_BOOKING_PATH,
  WORKFLOW_ASSESSMENT_BOOKING_PATH,
} from "@/contracts/workflow-assessment.contract";

const subscribe = () => () => {};

const clientSnapshot = () => true;

const serverSnapshot = () => false;

const excludePrivateVisits: BeforeSend = (event) => {
  const { pathname, searchParams } = new URL(event.url, window.location.origin);

  const path = pathname.replace(/\/$/, "");

  if (
    (path === LEGACY_SHOPPING_BOOKING_PATH || path === WORKFLOW_ASSESSMENT_BOOKING_PATH) &&
    searchParams.has("session_id")
  ) {
    return null;
  }

  return path === "/workflows/study-abroad" ? null : event;
};

export function SiteAnalytics() {
  // Analytics reads search params that are unavailable in Next's 404 render.
  const mounted = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);

  return mounted ? <Analytics beforeSend={excludePrivateVisits} /> : null;
}

import { type NextRequest, NextResponse } from "next/server";
import {
  assessmentCheckoutIdSchema,
  LEGACY_SHOPPING_BOOKING_PATH,
  WORKFLOW_ASSESSMENT_BOOKING_PATH,
  WORKFLOW_ASSESSMENT_SECTION,
} from "@/contracts/workflow-assessment.contract";

const allowedPublicFiles = new Set([
  "/opengraph-image",
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
]);

const unpublishedDiscoveryRoutes = new Set([
  "/.well-known/ard.json",
  "/.well-known/ai-catalog.json",
]);

const privateCheckoutHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

function normalizePagePath(path: string) {
  return path !== "/" ? path.replace(/\/$/, "") : path;
}

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;

  const normalizedPath = normalizePagePath(path);

  const isAsset =
    path.startsWith("/_next/") ||
    path.startsWith("/_vercel/") ||
    path.startsWith("/images/") ||
    path.startsWith("/videos/") ||
    path === "/favicon.ico" ||
    path === "/icon.svg" ||
    path === "/2b5064e8-eb63-4bb5-9d84-aac6fdb5ef1f.html";

  const isApiRoute = path === "/api" || path.startsWith("/api/");

  if (unpublishedDiscoveryRoutes.has(path) || /^\/(?:admin|auth)(?:\/|$)/.test(normalizedPath)) {
    return new NextResponse("Not found", { status: 404 });
  }

  if (normalizedPath === "/services-old") {
    const destination = new URL("/services", req.url);

    destination.search = req.nextUrl.search;

    return NextResponse.redirect(destination, 308);
  }

  if (normalizedPath === LEGACY_SHOPPING_BOOKING_PATH) {
    const { searchParams } = req.nextUrl;

    const sessionId = assessmentCheckoutIdSchema.safeParse(searchParams.get("session_id"));

    const destination = new URL(WORKFLOW_ASSESSMENT_SECTION, req.url);

    if (searchParams.get("checkout") === "returned" && sessionId.success) {
      destination.pathname = WORKFLOW_ASSESSMENT_BOOKING_PATH;
      destination.searchParams.set("checkout", "returned");
      destination.searchParams.set("session_id", sessionId.data);
      destination.searchParams.set("legacy", "1");
      destination.hash = "booking-status";
    }

    return NextResponse.redirect(destination, { status: 303, headers: privateCheckoutHeaders });
  }

  if (
    normalizedPath === WORKFLOW_ASSESSMENT_BOOKING_PATH &&
    req.nextUrl.searchParams.has("session_id")
  ) {
    // A same-origin Server Action still needs the browser's Origin header.
    return NextResponse.next({
      headers: { ...privateCheckoutHeaders, "Referrer-Policy": "strict-origin" },
    });
  }

  if (normalizedPath === "/workflows/study-abroad") {
    return NextResponse.next({ headers: { "Referrer-Policy": "no-referrer" } });
  }

  const isAllowedRoute =
    normalizedPath === "/" ||
    normalizedPath === "/services" ||
    normalizedPath === "/services/automations" ||
    normalizedPath === "/services/e-commerce" ||
    normalizedPath === "/work" ||
    normalizedPath === WORKFLOW_ASSESSMENT_BOOKING_PATH ||
    /^\/work\/[^/]+$/.test(normalizedPath) ||
    allowedPublicFiles.has(path);

  if (isAsset || isApiRoute || isAllowedRoute) {
    return NextResponse.next();
  }

  const destination = req.nextUrl.clone();

  destination.pathname = "/";

  return NextResponse.redirect(destination);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

import { type NextRequest, NextResponse } from "next/server";
import { publishedOffers, shoppingAssistantOffer } from "@/app/_config/offers";

const allowedGeneratedRoutes = new Set(["/opengraph-image", "/robots.txt", "/sitemap.xml"]);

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

  if (/^\/(?:admin|auth)(?:\/|$)/.test(normalizedPath)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const privateInvite = normalizedPath === "/workflows/study-abroad";

  const checkoutReturn =
    normalizedPath === shoppingAssistantOffer.path && req.nextUrl.searchParams.has("session_id");

  if (privateInvite || checkoutReturn) {
    const response = NextResponse.next();

    response.headers.set("Referrer-Policy", privateInvite ? "no-referrer" : "strict-origin");

    return response;
  }

  const isAllowedRoute =
    normalizedPath === "/" ||
    normalizedPath === "/work" ||
    publishedOffers.some(({ path }) => path === normalizedPath) ||
    /^\/work\/[^/]+$/.test(normalizedPath) ||
    allowedGeneratedRoutes.has(path);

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

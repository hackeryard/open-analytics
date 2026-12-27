import { NextRequest, NextResponse } from "next/server";
import {
  isDashboardHost,
  isApiHost,
  getDashboardUrl,
  getMainDomainUrl,
} from "@/lib/subdomain";

export const SESSION_COOKIE_NAME = "open_session";

// Marketing & SEO paths that belong exclusively on the Main Domain
const MARKETING_PATHS = [
  "/features",
  "/vs-google-analytics",
  "/pricing",
  "/privacy",
  "/privacy-policy",
  "/terms",
  "/refund-policy",
  "/contact",
  "/faq",
  "/analytics",
  "/observability",
  "/behavior",
  "/ai",
  "/open-source",
  "/self-hosting",
  "/alternatives",
  "/developers",
  "/tools",
  "/privacy-first-analytics",
  "/cookieless-analytics",
  "/security",
  "/demo",
];

// Internal platform workspace paths that belong exclusively on the Dashboard Subdomain
const DASHBOARD_PATHS = [
  "/dashboard",
  "/live-feed",
  "/audience",
  "/journeys",
  "/pages",
  "/events",
  "/labs",
  "/vitals",
  "/errors",
  "/ux",
  "/devices",
  "/tech",
  "/geo",
  "/acquisition",
  "/seo",
  "/strategies",
  "/ai-visibility",
  "/ai-aeo",
  "/projects",
  "/settings",
  "/billing",
  "/profile",
  "/notifications",
  "/visitors",
  "/admin",
];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const isApi = isApiHost(
    host,
    req.nextUrl.searchParams,
    req.headers.get("x-subdomain")
  );
  const isDashboard = isDashboardHost(
    host,
    req.nextUrl.searchParams,
    req.headers.get("x-subdomain")
  );

  // 1. Script Delivery: /open.js (Allow globally with permissive CORS)
  if (pathname === "/open.js") {
    if (req.method === "OPTIONS") {
      return new NextResponse(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
          "Access-Control-Max-Age": "86400",
        },
      });
    }
    const res = NextResponse.next();
    res.headers.set("Access-Control-Allow-Origin", "*");
    res.headers.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.headers.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
    return res;
  }

  // 2. SEO & Sitemap: strictly serve from apex domain (redirect if requested on subdomains)
  if (pathname === "/sitemap.xml" || pathname === "/robots.txt") {
    if (isDashboard || isApi) {
      const target = `https://openanalytics.org.in${pathname}`;
      return new NextResponse(null, {
        status: 301,
        headers: { Location: target },
      });
    }
    return NextResponse.next();
  }

  // 3. Allow Next.js internals, static assets, chunks, and public metadata
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname === "/favicon.ico" ||
    pathname.includes(".") // fonts, images, css, static files
  ) {
    return NextResponse.next();
  }

  // 3.1 Redirect legacy /tech route permanently to /devices
  if (pathname === "/tech" || pathname.startsWith("/tech/")) {
    const newPath = pathname.replace(/^\/tech/, "/devices");
    const targetUrl = isDashboard
      ? `${newPath}${search}`
      : getDashboardUrl(`${newPath}${search}`, host);
    return NextResponse.redirect(new URL(targetUrl, req.url), 301);
  }

  // 3. Allow Edge Telemetry Ingestion (supports /v1/collect, /collect, and /api/v1/*)
  const isTelemetryRoute =
    pathname === "/v1/collect" ||
    pathname === "/collect" ||
    pathname === "/v1/error" ||
    pathname === "/error" ||
    pathname === "/v1/identify" ||
    pathname === "/identify" ||
    pathname === "/v1/event-rules" ||
    pathname === "/event-rules" ||
    pathname.startsWith("/api/v1/");

  if (isTelemetryRoute) {
    const origin = req.headers.get("origin") || "*";
    if (req.method === "OPTIONS") {
      return new NextResponse(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS",
          "Access-Control-Allow-Headers":
            "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, X-API-Key, X-Project-ID, Authorization",
          "Access-Control-Max-Age": "86400",
          Vary: "Origin",
        },
      });
    }

    const res = NextResponse.next();
    res.headers.set("Access-Control-Allow-Origin", origin);
    res.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
    res.headers.set(
      "Access-Control-Allow-Headers",
      "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, X-API-Key, X-Project-ID, Authorization"
    );
    res.headers.set("Access-Control-Max-Age", "86400");
    res.headers.set("Vary", "Origin");
    return res;
  }

  // Helper to extract session token
  let token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    const authHeader = req.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7).trim();
    }
  }

  // Check if token is valid
  let isValidSession = false;
  if (token) {
    try {
      const parts = token.split(".");
      if (parts.length === 3) {
        const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const jsonPayload = decodeURIComponent(
          atob(base64)
            .split("")
            .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
            .join("")
        );
        const parsed = JSON.parse(jsonPayload);
        if (parsed.exp && parsed.exp * 1000 >= Date.now() && parsed.userId) {
          isValidSession = true;
        }
      }
    } catch {
      isValidSession = false;
    }
  }

  const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
  const isExplicitSubdomain = host.startsWith("api.") || host.startsWith("dashboard.");

  // =========================================================================
  // BRANCH LOCAL: NORMAL LOCALHOST DEVELOPMENT (Single domain, no subdomains)
  // All dashboard pages live under /dashboard and /dashboard/*; normal routes remain untouched.
  // =========================================================================
  if (isLocal && !isExplicitSubdomain) {
    const makeLocalHeaders = (isDash: boolean) => {
      const requestHeaders = new Headers(req.headers);
      requestHeaders.set("x-is-dashboard", isDash ? "1" : "0");
      requestHeaders.set("x-dashboard-prefix", "/dashboard");
      return requestHeaders;
    };

    // 1. Auth routes (/login, /register, OAuth, cron)
    const isAuthPath =
      pathname === "/login" ||
      pathname === "/register" ||
      pathname.startsWith("/api/auth/") ||
      pathname.startsWith("/api/cron");

    if (isAuthPath) {
      if (isValidSession && (pathname === "/login" || pathname === "/register")) {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
      return NextResponse.next({
        request: {
          headers: makeLocalHeaders(false),
        },
      });
    }

    // 2. Dashboard route and all /dashboard/* sub-routes
    if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
      if (!isValidSession) {
        const loginUrl = new URL("/login", req.url);
        loginUrl.searchParams.set("redirect", `${pathname}${search}`);
        const response = NextResponse.redirect(loginUrl);
        if (token) {
          response.cookies.delete(SESSION_COOKIE_NAME);
        }
        return response;
      }

      if (pathname === "/dashboard") {
        return NextResponse.next({
          request: {
            headers: makeLocalHeaders(true),
          },
        });
      }

      const subpath = pathname.slice("/dashboard".length);
      if (subpath === "/tech" || subpath.startsWith("/tech/")) {
        return NextResponse.redirect(new URL(`/dashboard${subpath.replace(/^\/tech/, "/devices")}${search}`, req.url), 301);
      }
      if (subpath === "/login" || subpath === "/register") {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }

      return NextResponse.rewrite(new URL(`${subpath}${search}`, req.url), {
        request: {
          headers: makeLocalHeaders(true),
        },
      });
    }

    // 3. Unprefixed legacy dashboard paths on localhost -> require auth and canonicalize under /dashboard/*
    const isLegacyDashboardPath =
      pathname.startsWith("/projects/") ||
      DASHBOARD_PATHS.some((p) => p !== "/dashboard" && (pathname === p || pathname.startsWith(p + "/")));

    if (isLegacyDashboardPath) {
      if (!isValidSession) {
        const loginUrl = new URL("/login", req.url);
        loginUrl.searchParams.set("redirect", `/dashboard${pathname}${search}`);
        const response = NextResponse.redirect(loginUrl);
        if (token) {
          response.cookies.delete(SESSION_COOKIE_NAME);
        }
        return response;
      }
      return NextResponse.redirect(new URL(`/dashboard${pathname}${search}`, req.url));
    }

    // 4. All other normal routes (marketing, docs, tools, API, root "/") remain untouched as public routes
    return NextResponse.next({
      request: {
        headers: makeLocalHeaders(false),
      },
    });
  }

  // =========================================================================
  // BRANCH 0: API & TELEMETRY SUBDOMAIN (isApi)
  // e.g. api.openanalytics.org.in or api.localhost:3005
  // =========================================================================
  if (isApi) {
    // A. Health & Status Root
    if (pathname === "/" || pathname === "/health" || pathname === "/status") {
      return NextResponse.json(
        {
          service: "OpenAnalytics Telemetry & Ingestion API",
          status: "operational",
          version: "v1",
          endpoints: {
            tracker: "/open.js",
            collect: "/v1/collect",
            error: "/v1/error",
            identify: "/v1/identify",
            rules: "/v1/event-rules",
          },
        },
        {
          status: 200,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // B. If a visitor opens dashboard or marketing web routes on the api subdomain, redirect appropriately
    if (
      pathname === "/login" ||
      pathname === "/register" ||
      DASHBOARD_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))
    ) {
      const targetUrl = getDashboardUrl(`${pathname}${search}`, host);
      return new NextResponse(null, {
        status: 307,
        headers: { Location: targetUrl },
      });
    }

    if (MARKETING_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
      const targetUrl = getMainDomainUrl(`${pathname}${search}`, host);
      return new NextResponse(null, {
        status: 307,
        headers: { Location: targetUrl },
      });
    }

    return NextResponse.next();
  }

  // =========================================================================
  // BRANCH A: MAIN MARKETING & SEO DOMAIN (!isDashboard)
  // =========================================================================
  if (!isDashboard) {
    // 1. If visitor navigates to /login or /register on main domain, redirect to dashboard subdomain
    if (pathname === "/login" || pathname === "/register") {
      const targetUrl = getDashboardUrl(`${pathname}${search}`, host);
      return new NextResponse(null, {
        status: 307,
        headers: {
          Location: targetUrl,
        },
      });
    }

    // 2. If visitor navigates to an internal dashboard workspace route, redirect to dashboard subdomain
    if (DASHBOARD_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
      const targetUrl = getDashboardUrl(`${pathname}${search}`, host);
      return new NextResponse(null, {
        status: 307,
        headers: {
          Location: targetUrl,
        },
      });
    }

    // 3. Marketing & SEO routes (/features, /pricing, /vs-google-analytics, /privacy, /faq, /docs, /)
    // Always render cleanly without dashboard chrome or auth friction
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-is-dashboard", "0");
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // =========================================================================
  // BRANCH B: DASHBOARD SUBDOMAIN (isDashboard)
  // =========================================================================

  // Canonicalize /dashboard/* on dashboard subdomain back to root /*
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    const cleanTarget = pathname === "/dashboard" ? "/" : pathname.slice("/dashboard".length);
    return NextResponse.redirect(new URL(`${cleanTarget}${search}`, req.url));
  }

  // 1. If visitor navigates to marketing-only routes on dashboard subdomain, redirect to main domain
  if (MARKETING_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    const targetUrl = getMainDomainUrl(`${pathname}${search}`, host);
    return new NextResponse(null, {
      status: 307,
      headers: {
        Location: targetUrl,
      },
    });
  }

  // 2. Public auth routes on dashboard subdomain (/login, /register, OAuth, cron)
  const isAuthPath =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/api/cron");

  if (isAuthPath) {
    // If user is ALREADY authenticated and visits /login or /register, redirect to dashboard overview
    if (isValidSession && (pathname === "/login" || pathname === "/register")) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-is-dashboard", "1");
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // 3. Developer documentation is accessible
  if (pathname === "/docs" || pathname.startsWith("/docs/")) {
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-is-dashboard", "1");
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // 4. Protect all dashboard platform workspaces & root overview (/)
  if (!isValidSession) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication required. Please log in." },
        { status: 401 }
      );
    }

    const loginUrl = new URL("/login", req.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("redirect", pathname);
    }
    const response = NextResponse.redirect(loginUrl);
    if (token) {
      response.cookies.delete(SESSION_COOKIE_NAME);
    }
    return response;
  }

  // Token is valid; proceed to dashboard destination
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-is-dashboard", "1");
  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static files
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
/**
 * Subdomain detection and cross-domain URL resolution utilities.
 * Segregates Open Analytics across a 3-tier architecture:
 * 1. Main Domain (openanalytics.org.in / localhost:3005): Strictly dedicated to SEO, marketing, and public documentation.
 * 2. Dashboard Subdomain (dashboard.openanalytics.org.in / dashboard.localhost:3005): Analytics platform workspace & auth.
 * 3. API Subdomain (api.openanalytics.org.in / api.localhost:3005): Ingestion & tracker script delivery (/open.js, /v1/collect, etc.).
 */

export function isDashboardHost(
  host?: string | null,
  searchParams?: URLSearchParams | null,
  headerSubdomain?: string | null
): boolean {
  if (searchParams?.get("subdomain") === "dashboard" || searchParams?.get("__subdomain") === "dashboard") {
    return true;
  }
  if (headerSubdomain === "dashboard") {
    return true;
  }
  if (!host) return false;

  const rawHost = host.toLowerCase().split(":")[0];
  return rawHost.startsWith("dashboard.");
}

export function isApiHost(
  host?: string | null,
  searchParams?: URLSearchParams | null,
  headerSubdomain?: string | null
): boolean {
  if (searchParams?.get("subdomain") === "api" || searchParams?.get("__subdomain") === "api") {
    return true;
  }
  if (headerSubdomain === "api") {
    return true;
  }
  if (!host) return false;

  const rawHost = host.toLowerCase().split(":")[0];
  return rawHost.startsWith("api.");
}

/**
 * Synchronous client-side check to determine if the active browser window is on the dashboard subdomain.
 */
export function isDashboardClient(): boolean {
  if (typeof window === "undefined") return false;

  const host = window.location.host.toLowerCase().split(":")[0];
  if (host.startsWith("dashboard.")) {
    return true;
  }

  const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
  if (isLocal) {
    const pathname = window.location.pathname;
    // In local development, ONLY /dashboard and /dashboard/* belong to the dashboard shell.
    return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get("subdomain") === "dashboard") {
    return true;
  }

  if (document.cookie.includes("open_subdomain=dashboard")) {
    return true;
  }

  return false;
}

/**
 * Prefixes an internal dashboard path with `prefix` (e.g. "/dashboard" in local dev, "" on dashboard subdomain).
 */
export function getDashboardPath(path: string, prefix = ""): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (!prefix) return normalized;
  const cleanPrefix = prefix.replace(/\/+$/, "");
  if (normalized === "/" || normalized === cleanPrefix) return cleanPrefix;
  if (normalized.startsWith(`${cleanPrefix}/`)) return normalized;
  return `${cleanPrefix}${normalized}`;
}

/**
 * Returns the dashboard overview home path:
 * - In local development on localhost/127.0.0.1 (without subdomain prefix): "/dashboard"
 * - On dashboard.* subdomain (production or explicit dashboard.localhost): "/"
 */
export function getDashboardHomePath(): string {
  if (typeof window === "undefined") return "/";
  const host = window.location.host.toLowerCase().split(":")[0];
  const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
  if (isLocal && !host.startsWith("dashboard.")) {
    return "/dashboard";
  }
  return "/";
}

/**
 * Returns the fully qualified URL to the Dashboard Subdomain.
 * E.g. in dev (normal localhost): "http://localhost:3005/dashboard" or "http://localhost:3005/dashboard/events"
 * E.g. in prod: "https://dashboard.openanalytics.org.in/events"
 */
export function getDashboardUrl(path = "/", currentHost?: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const isAuthTarget =
    normalizedPath === "/login" ||
    normalizedPath.startsWith("/login?") ||
    normalizedPath === "/register" ||
    normalizedPath.startsWith("/register?");
  const resolveLocalPath = () => {
    if (isAuthTarget) return normalizedPath;
    if (normalizedPath === "/" || normalizedPath === "/dashboard") return "/dashboard";
    if (normalizedPath.startsWith("/dashboard/")) return normalizedPath;
    return `/dashboard${normalizedPath}`;
  };

  if (typeof window !== "undefined") {
    const host = window.location.host;
    const proto = window.location.protocol;
    const rawHost = host.replace(/:\d+$/, "");
    const portMatch = host.match(/:\d+$/);
    const port = portMatch ? portMatch[0] : "";

    const cleanHost = rawHost.replace(/^(api\.|dashboard\.|www\.)/i, "");
    const isLocal = rawHost.includes("localhost") || rawHost.includes("127.0.0.1");

    if (rawHost.toLowerCase().startsWith("api.")) {
      const targetHost = `dashboard.${cleanHost}${port}`;
      return `${proto}//${targetHost}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    if (rawHost.toLowerCase().startsWith("dashboard.")) {
      return `${proto}//${host}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    if (isLocal) {
      return `${proto}//${host}${resolveLocalPath()}`;
    }

    const targetHost = `dashboard.${cleanHost}${port}`;
    return `${proto}//${targetHost}${normalizedPath === "/" ? "" : normalizedPath}`;
  }

  if (currentHost) {
    const rawHost = currentHost.replace(/:\d+$/, "");
    const portMatch = currentHost.match(/:\d+$/);
    const port = portMatch ? portMatch[0] : "";
    const isLocal = rawHost.includes("localhost") || rawHost.includes("127.0.0.1");
    const proto = isLocal ? "http" : "https";

    const cleanHost = rawHost.replace(/^(api\.|dashboard\.|www\.)/i, "");

    if (rawHost.toLowerCase().startsWith("api.")) {
      const targetHost = `dashboard.${cleanHost}${port}`;
      return `${proto}://${targetHost}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    if (rawHost.toLowerCase().startsWith("dashboard.")) {
      return `${proto}://${currentHost}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    if (isLocal) {
      return `${proto}://${currentHost}${resolveLocalPath()}`;
    }

    const targetHost = `dashboard.${cleanHost}${port}`;
    return `${proto}://${targetHost}${normalizedPath === "/" ? "" : normalizedPath}`;
  }

  // Environment fallback
  const base = process.env.NEXT_PUBLIC_APP_URL || "https://openanalytics.org.in";
  try {
    const url = new URL(base);
    if (url.hostname.includes("localhost") || url.hostname.includes("127.0.0.1")) {
      return `${url.origin}${resolveLocalPath()}`;
    }
    let hostname = url.hostname.replace(/^(api\.|dashboard\.|www\.)/i, "");
    url.hostname = `dashboard.${hostname}`;
    return `${url.origin}${normalizedPath === "/" ? "" : normalizedPath}`;
  } catch {
    return `https://dashboard.openanalytics.org.in${normalizedPath === "/" ? "" : normalizedPath}`;
  }
}

/**
 * Returns the fully qualified URL to the API & Telemetry Subdomain.
 * E.g. in dev: "http://api.localhost:3005/open.js"
 * E.g. in prod: "https://api.openanalytics.org.in/open.js"
 */
export function getApiUrl(path = "/", currentHost?: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (typeof window !== "undefined") {
    const host = window.location.host;
    const proto = window.location.protocol;
    const rawHost = host.replace(/:\d+$/, "");
    const portMatch = host.match(/:\d+$/);
    const port = portMatch ? portMatch[0] : "";

    const isLocal = rawHost.includes("localhost") || rawHost.includes("127.0.0.1");
    if (isLocal) {
      return `${proto}//${host}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    if (rawHost.toLowerCase().startsWith("api.")) {
      return `${proto}//${host}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    const cleanHost = rawHost.replace(/^(api\.|dashboard\.|www\.)/i, "");
    const targetHost = `api.${cleanHost}${port}`;

    return `${proto}//${targetHost}${normalizedPath === "/" ? "" : normalizedPath}`;
  }

  if (currentHost) {
    const rawHost = currentHost.replace(/:\d+$/, "");
    const portMatch = currentHost.match(/:\d+$/);
    const port = portMatch ? portMatch[0] : "";
    const isLocal = rawHost.includes("localhost") || rawHost.includes("127.0.0.1");
    const proto = isLocal ? "http" : "https";

    if (isLocal) {
      return `${proto}://${currentHost}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    if (rawHost.toLowerCase().startsWith("api.")) {
      return `${proto}://${currentHost}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    const cleanHost = rawHost.replace(/^(api\.|dashboard\.|www\.)/i, "");
    const targetHost = `api.${cleanHost}${port}`;

    return `${proto}://${targetHost}${normalizedPath === "/" ? "" : normalizedPath}`;
  }

  // Environment fallback
  const base = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_APP_URL || "https://openanalytics.org.in";
  try {
    const url = new URL(base);
    if (url.hostname.includes("localhost") || url.hostname.includes("127.0.0.1")) {
      return `${url.origin}${normalizedPath === "/" ? "" : normalizedPath}`;
    }
    let hostname = url.hostname.replace(/^(api\.|dashboard\.|www\.)/i, "");
    url.hostname = `api.${hostname}`;
    return `${url.origin}${normalizedPath === "/" ? "" : normalizedPath}`;
  } catch {
    return `https://api.openanalytics.org.in${normalizedPath === "/" ? "" : normalizedPath}`;
  }
}

/**
 * Returns the fully qualified URL to the Main Domain.
 * E.g. in dev: "http://localhost:3005"
 * E.g. in prod: "https://openanalytics.org.in"
 */
export function getMainDomainUrl(path = "/", currentHost?: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (typeof window !== "undefined") {
    const host = window.location.host;
    const proto = window.location.protocol;
    const portMatch = host.match(/:\d+$/);
    const port = portMatch ? portMatch[0] : "";
    const rawHost = host.replace(/:\d+$/, "");

    const cleanHost = rawHost.replace(/^(api\.|dashboard\.)/i, "");
    if (rawHost.toLowerCase().startsWith("api.") || rawHost.toLowerCase().startsWith("dashboard.")) {
      return `${proto}//${cleanHost}${port}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    const isLocal = rawHost.includes("localhost") || rawHost.includes("127.0.0.1");
    if (isLocal) {
      return `${proto}//${host}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    return `${proto}//${cleanHost}${port}${normalizedPath === "/" ? "" : normalizedPath}`;
  }

  if (currentHost) {
    const rawHost = currentHost.replace(/:\d+$/, "");
    const portMatch = currentHost.match(/:\d+$/);
    const port = portMatch ? portMatch[0] : "";
    const proto = (rawHost.includes("localhost") || rawHost.includes("127.0.0.1")) ? "http" : "https";

    const cleanHost = rawHost.replace(/^(api\.|dashboard\.)/i, "");
    if (rawHost.toLowerCase().startsWith("api.") || rawHost.toLowerCase().startsWith("dashboard.")) {
      return `${proto}://${cleanHost}${port}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    const isLocal = rawHost.includes("localhost") || rawHost.includes("127.0.0.1");
    if (isLocal) {
      return `${proto}://${currentHost}${normalizedPath === "/" ? "" : normalizedPath}`;
    }

    return `${proto}://${cleanHost}${port}${normalizedPath === "/" ? "" : normalizedPath}`;
  }

  // Environment fallback
  const base = process.env.NEXT_PUBLIC_APP_URL || "https://openanalytics.org.in";
  try {
    const url = new URL(base);
    if (url.hostname.includes("localhost") || url.hostname.includes("127.0.0.1")) {
      return `${url.origin}${normalizedPath === "/" ? "" : normalizedPath}`;
    }
    url.hostname = url.hostname.replace(/^(api\.|dashboard\.)/i, "");
    return `${url.origin}${normalizedPath === "/" ? "" : normalizedPath}`;
  } catch {
    return `https://openanalytics.org.in${normalizedPath === "/" ? "" : normalizedPath}`;
  }
}

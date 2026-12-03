/**
 * Sanitize redirect URLs to prevent open-redirect vulnerabilities.
 * Only allows internal paths that start with a single "/" and not "//".
 */
export function getSafeRedirectUrl(url?: string | null, fallback = "/"): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("://")) {
    return trimmed;
  }
  return fallback;
}

function isAdminRoute(path: string): boolean {
  const pathname = path.split(/[?#]/)[0];
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/**
 * Resolve post-login destination based on user role and optional safe `next` URL.
 * Admin users always land in `/admin` (or a requested `/admin/*` subpath).
 */
export function getPostLoginRedirectUrl(
  role?: string | null,
  rawNextUrl?: string | null
): string {
  const isAdmin = role?.trim().toLowerCase() === "admin";
  if (isAdmin) {
    const safeAdminNext = getSafeRedirectUrl(rawNextUrl, "/admin");
    return isAdminRoute(safeAdminNext) ? safeAdminNext : "/admin";
  }

  const safeUserNext = getSafeRedirectUrl(rawNextUrl, "/");
  return isAdminRoute(safeUserNext) ? "/" : safeUserNext;
}

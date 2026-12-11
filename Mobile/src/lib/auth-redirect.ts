import type { User } from "@/types/auth";

export const ADMIN_HOME_ROUTE = "/(admin)" as const;
export const CUSTOMER_HOME_ROUTE = "/(tabs)" as const;
export const LOGIN_ROUTE = "/(auth)/login" as const;

export function isAdminRole(role?: string | null): boolean {
  return Boolean(role && role.trim().toLowerCase() === "admin");
}

export function isActiveAdminUser(
  user?: Pick<User, "role" | "status"> | null
): boolean {
  if (!user) return false;
  const roleMatches = isAdminRole(user.role);
  const statusActive =
    !user.status || user.status.trim().toUpperCase() === "ACTIVE";
  return roleMatches && statusActive;
}

export function getSafeRedirectPath(
  url?: string | null,
  fallback: string = CUSTOMER_HOME_ROUTE
): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.includes("://")
  ) {
    return trimmed;
  }
  return fallback;
}

export function isAdminRoutePath(path: string): boolean {
  const pathname = path.split(/[?#]/)[0];
  return (
    pathname === "/(admin)" ||
    pathname.startsWith("/(admin)/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  );
}

function normalizeAdminRoutePath(path: string): string {
  if (path === "/admin" || path.startsWith("/admin/")) {
    return path.replace(/^\/admin(?=\/|$)/, "/(admin)");
  }
  return path;
}

export function getPostLoginRoute(
  userOrRole?: Pick<User, "role" | "status"> | string | null,
  rawNextUrl?: string | null
): string {
  const isAdmin =
    typeof userOrRole === "string" || userOrRole == null
      ? isAdminRole(userOrRole)
      : isActiveAdminUser(userOrRole);

  if (isAdmin) {
    const safeAdminNext = getSafeRedirectPath(rawNextUrl, ADMIN_HOME_ROUTE);
    return isAdminRoutePath(safeAdminNext)
      ? normalizeAdminRoutePath(safeAdminNext)
      : ADMIN_HOME_ROUTE;
  }

  const safeUserNext = getSafeRedirectPath(rawNextUrl, CUSTOMER_HOME_ROUTE);
  return isAdminRoutePath(safeUserNext) ? CUSTOMER_HOME_ROUTE : safeUserNext;
}

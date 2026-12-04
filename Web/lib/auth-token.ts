const ACCESS_TOKEN_KEY = "phone_shop_access_token";
const LEGACY_ACCESS_TOKEN_KEY = "access_token";
export const ACCESS_TOKEN_COOKIE_NAME = "access_token";

/**
 * Read the access token used by both the browser API client and the server admin guard.
 */
export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;

  try {
    const cookiePrefix = `${ACCESS_TOKEN_COOKIE_NAME}=`;
    const cookie = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(cookiePrefix));
    if (cookie) {
      try {
        const token = decodeURIComponent(cookie.slice(cookiePrefix.length));
        if (token) return token;
      } catch {
        const token = cookie.slice(cookiePrefix.length);
        if (token) return token;
      }
    }

    return (
      localStorage.getItem(ACCESS_TOKEN_KEY) ||
      localStorage.getItem(LEGACY_ACCESS_TOKEN_KEY)
    );
  } catch {
    return null;
  }
}

/**
 * Persist access token in localStorage and a same-origin cookie for SSR/Proxy checks.
 */
export function setStoredAccessToken(token: string): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
    localStorage.setItem(LEGACY_ACCESS_TOKEN_KEY, token);

    document.cookie = `${ACCESS_TOKEN_COOKIE_NAME}=${encodeURIComponent(
      token
    )}; path=/; max-age=86400; SameSite=Lax`;
  } catch {
    console.warn("Cannot save access token");
  }
}

/**
 * Remove access token from localStorage and expire the access_token cookie.
 */
export function removeStoredAccessToken(): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);

    document.cookie = `${ACCESS_TOKEN_COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
  } catch {
    console.warn("Cannot remove access token");
  }
}

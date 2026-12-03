import type { AccountResponse } from "@/types/auth";

export interface VerifiedAdminSession {
  isAuthenticated: boolean;
  isAdmin: boolean;
  user: AccountResponse | null;
  refreshedAccessToken: string | null;
}

const UNAUTHENTICATED_SESSION: VerifiedAdminSession = {
  isAuthenticated: false,
  isAdmin: false,
  user: null,
  refreshedAccessToken: null,
};

function normalizeCookieToken(raw?: string | null): string | null {
  if (!raw) return null;
  let value = raw.trim();
  if (!value) return null;

  try {
    value = decodeURIComponent(value).trim();
  } catch {
    // Keep original trimmed value if malformed URI sequence
  }

  if (!value || value === "undefined" || value === "null") {
    return null;
  }
  return value;
}

function normalizeApiBase(rawUrl: string): string {
  let cleaned = rawUrl.trim().replace(/\/+$/, "");
  if (!cleaned.endsWith("/api")) {
    cleaned += "/api";
  }
  return cleaned;
}

function getCandidateBackendApiBases(): string[] {
  const candidates = [
    process.env.BACKEND_INTERNAL_URL,
    process.env.NEXT_PUBLIC_BACKEND_URL,
    "http://localhost:8080/api",
  ]
    .filter((value): value is string => Boolean(value && value.trim()))
    .map(normalizeApiBase);

  return Array.from(new Set(candidates));
}

async function fetchBackend(
  path: string,
  init: RequestInit
): Promise<Response | null> {
  const cleanPath = path.replace(/^\/+/, "");
  const bases = getCandidateBackendApiBases();

  for (const base of bases) {
    try {
      return await fetch(`${base}/${cleanPath}`, {
        ...init,
        cache: "no-store",
      });
    } catch {
      // Try next backend URL candidate (e.g. Docker hostname vs localhost in dev)
    }
  }

  return null;
}

async function fetchAccountWithToken(
  accessToken: string
): Promise<{ status: number; account: AccountResponse | null }> {
  const response = await fetchBackend("auth/account", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });

  if (!response) {
    return { status: 0, account: null };
  }

  if (!response.ok) {
    return { status: response.status, account: null };
  }

  try {
    const account = (await response.json()) as AccountResponse;
    return { status: response.status, account };
  } catch {
    return { status: response.status, account: null };
  }
}

async function refreshAccessTokenFromCookie(
  refreshToken: string
): Promise<string | null> {
  const response = await fetchBackend("auth/refresh", {
    method: "POST",
    headers: {
      Cookie: `refresh_token=${refreshToken}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: "{}",
  });

  if (!response || !response.ok) {
    return null;
  }

  try {
    const data = (await response.json()) as {
      accessToken?: string;
      data?: { accessToken?: string };
    };
    const token = data.accessToken || data.data?.accessToken;
    return normalizeCookieToken(token);
  } catch {
    return null;
  }
}

function isActiveAdminAccount(account: AccountResponse | null): boolean {
  if (!account) return false;
  return (
    account.status?.toUpperCase() === "ACTIVE" &&
    account.role?.toUpperCase() === "ADMIN"
  );
}

/**
 * Verify the current session against the backend `/api/auth/account` endpoint
 * using cookies from incoming SSR or Proxy requests.
 */
export async function verifyAdminFromCookies(tokens: {
  accessToken?: string | null;
  refreshToken?: string | null;
}): Promise<VerifiedAdminSession> {
  const accessToken = normalizeCookieToken(tokens.accessToken);
  const refreshToken = normalizeCookieToken(tokens.refreshToken);

  if (!accessToken && !refreshToken) {
    return UNAUTHENTICATED_SESSION;
  }

  if (accessToken) {
    const { account } = await fetchAccountWithToken(accessToken);
    if (account) {
      return {
        isAuthenticated: true,
        isAdmin: isActiveAdminAccount(account),
        user: account,
        refreshedAccessToken: null,
      };
    }
  }

  if (refreshToken) {
    const refreshedAccessToken = await refreshAccessTokenFromCookie(refreshToken);
    if (refreshedAccessToken) {
      const { account } = await fetchAccountWithToken(refreshedAccessToken);
      if (account) {
        return {
          isAuthenticated: true,
          isAdmin: isActiveAdminAccount(account),
          user: account,
          refreshedAccessToken,
        };
      }
    }
  }

  return UNAUTHENTICATED_SESSION;
}

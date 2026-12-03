import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ACCESS_TOKEN_COOKIE_NAME } from "@/lib/auth-token";
import { verifyAdminFromCookies } from "@/lib/server-auth";

const REFRESHED_ACCESS_TOKEN_HEADER = "x-refreshed-access-token";

export async function proxy(request: NextRequest) {
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get("refresh_token")?.value;

  const session = await verifyAdminFromCookies({
    accessToken,
    refreshToken,
  });

  if (!session.isAdmin) {
    return NextResponse.rewrite(new URL("/403", request.url), {
      status: 403,
    });
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(REFRESHED_ACCESS_TOKEN_HEADER);
  if (session.refreshedAccessToken) {
    requestHeaders.set(
      REFRESHED_ACCESS_TOKEN_HEADER,
      session.refreshedAccessToken
    );
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  if (session.refreshedAccessToken) {
    response.cookies.set(ACCESS_TOKEN_COOKIE_NAME, session.refreshedAccessToken, {
      path: "/",
      maxAge: 86400,
      sameSite: "lax",
    });
  }

  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};

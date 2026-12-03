import type { Metadata } from "next";
import React from "react";
import { cookies, headers } from "next/headers";
import { forbidden } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AuthWrapper } from "@/context/AuthContext";
import { ACCESS_TOKEN_COOKIE_NAME } from "@/lib/auth-token";
import { verifyAdminFromCookies } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    template: "%s | Quản trị Phone Store",
    default: "Quản trị hệ thống | Phone Store",
  },
  description: "Khu vực quản trị cửa hàng điện thoại Phone Store.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const accessToken =
    headerStore.get("x-refreshed-access-token") ||
    cookieStore.get(ACCESS_TOKEN_COOKIE_NAME)?.value;
  const refreshToken = cookieStore.get("refresh_token")?.value;

  const session = await verifyAdminFromCookies({
    accessToken,
    refreshToken,
  });

  if (!session.isAdmin) {
    forbidden();
  }

  return (
    <AuthWrapper>
      <AdminShell>{children}</AdminShell>
    </AuthWrapper>
  );
}

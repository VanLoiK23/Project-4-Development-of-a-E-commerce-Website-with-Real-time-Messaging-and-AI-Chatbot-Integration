import { Metadata } from "next";
import { Suspense } from "react";
import {
  ResetPasswordLoading,
  ResetPasswordView,
} from "@/components/auth/ResetPasswordView";

export const metadata: Metadata = {
  title: "Đặt lại mật khẩu",
  description: "Tạo mật khẩu mới cho tài khoản Phone Store của bạn.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string }>;
}

async function ResetPasswordQueryContent({
  searchParams,
}: ResetPasswordPageProps) {
  const { token } = await searchParams;
  return <ResetPasswordView token={token} />;
}

export default function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  return (
    <Suspense fallback={<ResetPasswordLoading />}>
      <ResetPasswordQueryContent searchParams={searchParams} />
    </Suspense>
  );
}

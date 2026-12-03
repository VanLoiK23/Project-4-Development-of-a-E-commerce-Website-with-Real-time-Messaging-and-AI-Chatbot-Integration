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

interface ResetPasswordTokenPageProps {
  params: Promise<{ token: string }>;
}

async function ResetPasswordTokenContent({
  params,
}: ResetPasswordTokenPageProps) {
  const { token } = await params;

  let decodedToken = token;
  try {
    decodedToken = decodeURIComponent(token);
  } catch {
    decodedToken = token;
  }

  return <ResetPasswordView token={decodedToken} />;
}

export default function ResetPasswordTokenPage({
  params,
}: ResetPasswordTokenPageProps) {
  return (
    <Suspense fallback={<ResetPasswordLoading />}>
      <ResetPasswordTokenContent params={params} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { AccountSettingsLayout } from "@/components/account/AccountSettingsLayout";
import { ChangePasswordPanel } from "@/components/account/ChangePasswordPanel";

export const metadata: Metadata = {
  title: "Đổi mật khẩu | Phone Store",
  description: "Thiết lập mật khẩu cho tài khoản Phone Store.",
  robots: { index: false },
};

export default function ChangePasswordPage() {
  return (
    <AccountSettingsLayout
      activeSection="password"
      title="Đổi mật khẩu"
      description="Quản lý mật khẩu dùng để đăng nhập vào tài khoản của bạn."
    >
      <ChangePasswordPanel />
    </AccountSettingsLayout>
  );
}

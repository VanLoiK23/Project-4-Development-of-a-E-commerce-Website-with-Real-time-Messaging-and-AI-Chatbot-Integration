import type { Metadata } from "next";
import { AccountSettingsLayout } from "@/components/account/AccountSettingsLayout";
import { AccountProfilePanel } from "@/components/account/AccountProfilePanel";

export const metadata: Metadata = {
  title: "Quản lý tài khoản | Phone Store",
  description: "Xem thông tin tài khoản khách hàng tại Phone Store.",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <AccountSettingsLayout
      activeSection="profile"
      title="Quản lý tài khoản"
      description="Xem thông tin và thiết lập tài khoản khách hàng của bạn."
    >
      <AccountProfilePanel />
    </AccountSettingsLayout>
  );
}

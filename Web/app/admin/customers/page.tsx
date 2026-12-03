import type { Metadata } from "next";
import { AdminAccountsView } from "@/components/admin/accounts/AdminAccountsView";

export const metadata: Metadata = {
  title: "Quản lý khách hàng",
};

export default function AdminCustomersPage() {
  return (
    <AdminAccountsView
      title="Quản lý khách hàng"
      subtitle="Theo dõi danh sách tài khoản khách hàng, tìm kiếm, lọc trạng thái, thêm mới, chỉnh sửa, khóa/mở khóa hoặc xóa vĩnh viễn."
    />
  );
}

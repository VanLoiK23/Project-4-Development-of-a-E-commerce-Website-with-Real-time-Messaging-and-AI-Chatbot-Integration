import type { Metadata } from "next";
import { AdminPlaceholderView } from "@/components/admin/AdminPlaceholderView";

export const metadata: Metadata = { title: "Nhà cung cấp" };

export default function AdminSuppliersPage() {
  return (
    <AdminPlaceholderView
      title="Nhà cung cấp"
      groupName="Quản lý cửa hàng"
      description="Quản lý thông tin đối tác, đầu mối liên hệ và lịch sử cung cấp hàng hóa."
      endpointHint="/api/admin/suppliers"
    />
  );
}

import type { Metadata } from "next";
import { AdminPlaceholderView } from "@/components/admin/AdminPlaceholderView";

export const metadata: Metadata = { title: "Phiếu nhập" };

export default function AdminImportsPage() {
  return (
    <AdminPlaceholderView
      title="Phiếu nhập"
      groupName="Quản lý cửa hàng"
      description="Lập phiếu nhập kho, kiểm soát số lượng nhập và giá vốn sản phẩm."
      endpointHint="/api/admin/phieunhap"
    />
  );
}

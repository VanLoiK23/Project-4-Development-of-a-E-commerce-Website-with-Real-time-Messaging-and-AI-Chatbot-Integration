import type { Metadata } from "next";
import { AdminPlaceholderView } from "@/components/admin/AdminPlaceholderView";

export const metadata: Metadata = {
  title: "Thuộc tính sản phẩm",
};

export default function AdminAttributesPage() {
  return (
    <AdminPlaceholderView
      title="Thuộc tính sản phẩm"
      groupName="Quản lý cửa hàng"
      description="Quản lý thương hiệu, xuất xứ, màu sắc, RAM và dung lượng ROM dùng chung cho các phiên bản sản phẩm."
      endpointHint="/api/admin/attributes"
    />
  );
}

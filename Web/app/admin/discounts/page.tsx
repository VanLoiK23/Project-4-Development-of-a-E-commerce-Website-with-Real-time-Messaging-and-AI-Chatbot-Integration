import type { Metadata } from "next";
import { AdminPlaceholderView } from "@/components/admin/AdminPlaceholderView";

export const metadata: Metadata = { title: "Mã giảm giá" };

export default function AdminDiscountsPage() {
  return (
    <AdminPlaceholderView
      title="Mã giảm giá"
      groupName="Quản lý bán hàng"
      description="Thiết lập mã khuyến mãi, điều kiện áp dụng, giới hạn lượt dùng và thời gian hiệu lực."
      endpointHint="/api/admin/discounts"
    />
  );
}

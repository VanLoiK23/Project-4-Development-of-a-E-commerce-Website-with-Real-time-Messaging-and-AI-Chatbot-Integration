import type { Metadata } from "next";
import { AdminPlaceholderView } from "@/components/admin/AdminPlaceholderView";

export const metadata: Metadata = { title: "Slide" };

export default function AdminSlidesPage() {
  return (
    <AdminPlaceholderView
      title="Slide"
      groupName="Quản lý cửa hàng"
      description="Quản lý danh sách banner quảng cáo và trình chiếu trang chủ."
      endpointHint="/api/admin/slides"
    />
  );
}

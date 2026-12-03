import type { Metadata } from "next";
import { AdminPlaceholderView } from "@/components/admin/AdminPlaceholderView";

export const metadata: Metadata = { title: "Bình luận sản phẩm" };

export default function AdminCommentsPage() {
  return (
    <AdminPlaceholderView
      title="Bình luận sản phẩm"
      groupName="Quản lý bán hàng"
      description="Kiểm duyệt đánh giá sản phẩm, phản hồi khách hàng và theo dõi phân tích cảm xúc ABSA."
      endpointHint="/api/admin/comments"
    />
  );
}

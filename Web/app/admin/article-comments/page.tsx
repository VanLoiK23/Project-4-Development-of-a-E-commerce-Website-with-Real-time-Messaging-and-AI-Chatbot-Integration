import type { Metadata } from "next";
import { AdminPlaceholderView } from "@/components/admin/AdminPlaceholderView";

export const metadata: Metadata = { title: "Bình luận bài viết" };

export default function AdminArticleCommentsPage() {
  return (
    <AdminPlaceholderView
      title="Bình luận bài viết"
      groupName="Quản lý cửa hàng"
      description="Theo dõi, kiểm duyệt và phản hồi bình luận của độc giả trên các bài viết."
      endpointHint="/api/admin/article-comments"
    />
  );
}

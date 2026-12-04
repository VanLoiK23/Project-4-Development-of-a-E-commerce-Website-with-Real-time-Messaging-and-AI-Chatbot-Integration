import type { Metadata } from "next";
import { AdminArticleCommentsView } from "@/components/admin/AdminArticleCommentsView";

export const metadata: Metadata = { title: "Bình luận bài viết" };

export default function AdminArticleCommentsPage() {
  return <AdminArticleCommentsView />;
}

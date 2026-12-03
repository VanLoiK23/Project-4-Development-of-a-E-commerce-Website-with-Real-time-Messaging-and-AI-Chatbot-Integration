import type { Metadata } from "next";
import { ForbiddenView } from "@/components/auth/ForbiddenView";

export const metadata: Metadata = {
  title: "403 – Không có quyền truy cập",
  description: "Bạn không có quyền truy cập vào trang quản trị.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ForbiddenStatusPage() {
  return <ForbiddenView />;
}

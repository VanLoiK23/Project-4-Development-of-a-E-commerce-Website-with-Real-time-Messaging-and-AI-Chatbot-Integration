import Link from "next/link";
import { ChevronRight, Clock, ShieldCheck } from "lucide-react";
import { Icon } from "@/components/ui/Icon";

export interface CheckoutHeaderProps {
  itemCount?: number;
  isDirect?: boolean;
  backHref?: string;
}

/**
 * Checkout page header featuring HVL Shop branding, breadcrumb,
 * and a concise notice regarding the 15-minute online payment hold window.
 */
export function CheckoutHeader({
  itemCount,
  isDirect = false,
  backHref = "/products",
}: CheckoutHeaderProps) {
  return (
    <header className="mb-6 rounded-xl border border-line bg-surface px-5 py-6 sm:px-8 shadow-sm">
      <div className="flex flex-col items-center text-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-tech-soft px-3 py-1 text-xs font-semibold text-tech">
          <Icon icon={ShieldCheck} size={14} />
          <span>Phone Store · Thiết bị công nghệ chính hãng</span>
        </span>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
          Thanh toán
        </h1>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-2">
          <Link
            href="/"
            className="hover:text-tech transition-colors font-medium rounded-xs"
          >
            Trang chủ
          </Link>
          <Icon icon={ChevronRight} size={14} className="text-ink-3" />
          <Link
            href={isDirect ? backHref : "/cart"}
            className="hover:text-tech transition-colors font-medium rounded-xs"
          >
            {isDirect ? "Mua ngay" : "Giỏ hàng"}
          </Link>
          <Icon icon={ChevronRight} size={14} className="text-ink-3" />
          <span className="font-semibold text-ink" aria-current="page">
            Thanh toán
          </span>
          {typeof itemCount === "number" && itemCount > 0 && (
            <span className="text-xs text-ink-3 ml-1">({itemCount} sản phẩm)</span>
          )}
        </nav>

        <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-line bg-surface-subtle px-3.5 py-2 text-xs text-ink-2">
          <Icon icon={Clock} size={14} className="text-tech shrink-0" />
          <span>
            Lưu ý: Đơn hàng thanh toán online (MoMo / VNPay) được giữ tồn kho tối đa{" "}
            <strong className="font-semibold text-ink">15 phút</strong> trước khi tự động hủy nếu chưa hoàn tất.
          </span>
        </div>
      </div>
    </header>
  );
}

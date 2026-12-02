"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Loader2,
  LogIn,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { formatVND } from "@/lib/formatters";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { formatCartItemVariant, type CartItemResponse } from "@/types/cart";
import {
  CartConfirmModal,
  type CartConfirmTarget,
} from "@/components/cart/CartConfirmModal";

export function CartView() {
  const router = useRouter();
  const { auth, isAppLoading: isAuthLoading } = useAuth();
  const {
    cart,
    cartCount,
    isLoading,
    isUpdating,
    updateQuantity,
    removeItem,
    clearCart,
    refreshCart,
  } = useCart();
  const shippingFee = cart?.feeShip ?? 0;


  const [activeItemId, setActiveItemId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<CartConfirmTarget | null>(null);

  // Tải giỏ hàng khi người dùng đã đăng nhập
  useEffect(() => {
    if (auth.isAuthenticated) {
      refreshCart();
    }
  }, [auth.isAuthenticated, refreshCart]);

  // Xử lý thay đổi số lượng
  const handleQuantityChange = async (
    item: CartItemResponse,
    delta: number
  ) => {
    const newQty = item.soluong + delta;
    if (newQty <= 0) {
      setConfirmTarget({ type: "item", item });
      return;
    }

    setActiveItemId(item.id);
    setErrorMessage(null);
    try {
      const res = await updateQuantity(item.id, newQty);
      if (!res.ok && res.message) {
        setErrorMessage(res.message);
      }
    } catch {
      setErrorMessage("Không thể cập nhật số lượng.");
    } finally {
      setActiveItemId(null);
    }
  };

  // Mở hộp thoại xác nhận xóa một sản phẩm
  const requestRemoveItem = (item: CartItemResponse) => {
    setConfirmTarget({ type: "item", item });
  };

  // Mở hộp thoại xác nhận xóa toàn bộ giỏ hàng
  const requestClearCart = () => {
    setConfirmTarget({ type: "clear", itemCount: items.length });
  };

  // Thực thi xóa sau khi người dùng bấm "Xác nhận xóa"
  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;

    setErrorMessage(null);
    if (confirmTarget.type === "item") {
      const targetItemId = confirmTarget.item.id;
      setActiveItemId(targetItemId);
      try {
        const res = await removeItem(targetItemId);
        if (!res.ok && res.message) {
          setErrorMessage(res.message);
        }
        setConfirmTarget(null);
      } catch {
        setErrorMessage("Không thể xóa sản phẩm khỏi giỏ.");
        setConfirmTarget(null);
      } finally {
        setActiveItemId(null);
      }
      return;
    }

    setIsClearing(true);
    try {
      const res = await clearCart();
      if (!res.ok && res.message) {
        setErrorMessage(res.message);
      }
      setConfirmTarget(null);
    } catch {
      setErrorMessage("Không thể dọn sạch giỏ hàng.");
      setConfirmTarget(null);
    } finally {
      setIsClearing(false);
    }
  };

  // 1. Trạng thái đang tải xác thực hoặc tải giỏ hàng lần đầu
  if (isAuthLoading || (isLoading && !cart)) {
    return (
      <div className="space-y-6">
        <div className="mb-5 flex items-start justify-between gap-4 sm:mb-7">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Giỏ hàng</h1>
            <Skeleton className="mt-1 h-4 w-24 rounded" />
          </div>
        </div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="rounded-xl border border-line bg-surface p-5 space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="grid grid-cols-[80px_minmax(0,1fr)_80px] gap-3 py-4 border-b border-line/60 last:border-b-0"
              >
                <Skeleton className="h-20 w-20 rounded-lg" />
                <div className="space-y-2">
                  <Skeleton className="h-5 w-2/3 rounded-md" />
                  <Skeleton className="h-4 w-1/2 rounded-md" />
                  <Skeleton className="h-8 w-28 rounded-md" />
                </div>
                <Skeleton className="h-5 w-20 justify-self-end rounded-md" />
              </div>
            ))}
          </div>
          <div className="h-72 rounded-xl border border-line bg-surface p-5 space-y-4">
            <Skeleton className="h-6 w-36 rounded-md" />
            <div className="mt-6 space-y-3">
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-12 w-full rounded-md mt-4" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Trạng thái chưa đăng nhập
  if (!auth.isAuthenticated) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 sm:p-12 text-center max-w-lg mx-auto shadow-xs">
        <div className="w-16 h-16 rounded-full bg-brand/10 text-brand flex items-center justify-center mx-auto mb-4">
          <Icon icon={LogIn} size={28} />
        </div>
        <h2 className="text-xl font-bold text-ink">
          Vui lòng đăng nhập để xem giỏ hàng
        </h2>
        <p className="mt-2 text-sm text-ink-2 leading-relaxed">
          Đăng nhập vào tài khoản của bạn để xem các sản phẩm đã lưu, đồng bộ giỏ
          hàng trên các thiết bị và tiến hành đặt hàng nhanh chóng.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            variant="primary"
            size="lg"
            onClick={() => router.push("/login?redirect=/cart")}
            className="w-full sm:w-auto min-w-[160px] gap-2"
          >
            <Icon icon={LogIn} size={16} />
            <span>Đăng nhập ngay</span>
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => router.push("/products")}
            className="w-full sm:w-auto min-w-[160px]"
          >
            <span>Tiếp tục mua sắm</span>
          </Button>
        </div>
      </div>
    );
  }

  const items = cart?.items || [];
  const subtotal = cart?.totalPrice ?? 0;
  const total = Math.max(0, subtotal + shippingFee);

  // 3. Trạng thái giỏ hàng trống
  if (items.length === 0) {
    return (
      <div className="space-y-6">
        <div className="mb-5 flex items-start justify-between gap-4 sm:mb-7">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Giỏ hàng</h1>
            <p className="mt-1 text-sm text-ink-2">Chưa có sản phẩm nào</p>
          </div>
        </div>
        <EmptyState
          icon={ShoppingBag}
          title="Giỏ hàng của bạn đang trống"
          description="Hãy khám phá các dòng điện thoại mới nhất và thêm vào giỏ hàng nhé."
          actionLabel="Tiếp tục mua sắm"
          onAction={() => router.push("/products")}
          className="min-h-[340px] bg-surface rounded-2xl border border-line p-8"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tiêu đề & Tiến trình thanh toán */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Giỏ hàng
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            {cartCount > 0 ? `${cartCount} sản phẩm` : "Chưa có sản phẩm"}
          </p>
        </div>

        <ol
          aria-label="Tiến trình thanh toán"
          className="hidden items-center gap-2 text-xs text-ink-3 sm:flex"
        >
          <li className="flex items-center gap-1.5 rounded-full bg-surface-subtle px-3 py-2 font-medium text-ink">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[10px] text-ink-inverse">
              1
            </span>
            Giỏ hàng
          </li>
          <li aria-hidden="true" className="h-px w-5 bg-line" />
          <li className="flex items-center gap-1.5 px-1 py-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line text-[10px]">
              2
            </span>
            Giao hàng
          </li>
          <li aria-hidden="true" className="h-px w-5 bg-line" />
          <li className="flex items-center gap-1.5 px-1 py-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line text-[10px]">
              3
            </span>
            Thanh toán
          </li>
        </ol>
      </div>

      {/* Thông báo lỗi nếu có */}
      {errorMessage && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-danger-soft border border-danger/30 text-danger text-sm flex items-center justify-between"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-xs underline font-semibold ml-3"
          >
            Đóng
          </button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Danh sách sản phẩm trong giỏ */}
        <section
          aria-label="Sản phẩm trong giỏ hàng"
          className="overflow-hidden rounded-xl border border-line bg-surface"
        >
          {/* Header của danh sách */}
          <div className="flex items-center justify-between px-4 py-3 bg-surface-subtle/50 border-b border-line text-xs font-semibold text-ink-2">
            <span>Sản phẩm ({items.length})</span>
            <button
              type="button"
              onClick={requestClearCart}
              disabled={isClearing || isUpdating}
              className="text-ink-3 hover:text-danger flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
              title="Xóa toàn bộ sản phẩm trong giỏ"
            >
              <Icon icon={Trash2} size={13} />
              <span>{isClearing ? "Đang xóa..." : "Xóa tất cả"}</span>
            </button>
          </div>

          {items.map((item, index) => {
            const isItemBusy = activeItemId === item.id;
            const itemPrice = item.price ?? 0;
            const itemSubtotal = item.subtotal ?? itemPrice * item.soluong;
            const variantText = formatCartItemVariant(item);
            const imageSrc = item.image || "/images/placeholder-phone.webp";

            return (
              <article
                key={item.id}
                className={cn(
                  "grid grid-cols-[80px_minmax(0,1fr)_auto] gap-3 px-4 py-4 sm:grid-cols-[96px_minmax(0,1fr)_130px] sm:gap-4 sm:px-5 transition-opacity",
                  index > 0 && "border-t border-line",
                  isItemBusy && "opacity-60 pointer-events-none"
                )}
              >
                {/* Ảnh sản phẩm */}
                <div className="relative h-20 w-20 overflow-hidden rounded-lg bg-canvas sm:h-24 sm:w-24 border border-line/60 shrink-0">
                  <Image
                    src={imageSrc}
                    alt={item.productName || "Sản phẩm"}
                    fill
                    sizes="(max-width: 640px) 80px, 96px"
                    className="object-contain p-2"
                  />
                </div>

                {/* Thông tin sản phẩm */}
                <div className="min-w-0 py-0.5 flex flex-col justify-between">
                  <div>
                    <h2 className="truncate text-sm font-semibold text-ink sm:text-base">
                      {item.productName || "Sản phẩm"}
                    </h2>
                    <p className="mt-1 text-xs text-ink-2 font-medium">
                      {variantText}
                    </p>
                    <p className="mt-1 hidden text-[11px] text-ink-3 sm:block">
                      Mã phiên bản: #{item.maPhienBanSp}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-success font-medium">
                      <Check size={13} aria-hidden="true" />
                      Còn hàng
                    </p>
                  </div>

                  {/* Nút tăng giảm số lượng & xóa */}
                  <div className="mt-3 flex items-center gap-3">
                    <div
                      className="inline-flex h-9 items-center rounded-lg border border-line bg-surface"
                      aria-label={`Số lượng ${item.productName}`}
                    >
                      <button
                        type="button"
                        onClick={() => handleQuantityChange(item, -1)}
                        disabled={isItemBusy || isUpdating}
                        className="flex h-9 w-9 items-center justify-center text-ink-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
                        aria-label={`Giảm số lượng ${item.productName}`}
                      >
                        <Icon icon={Minus} size={13} />
                      </button>

                      <span
                        className="min-w-8 text-center text-sm font-semibold text-ink"
                        aria-live="polite"
                      >
                        {isItemBusy ? (
                          <Loader2 size={13} className="animate-spin inline" />
                        ) : (
                          item.soluong
                        )}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleQuantityChange(item, 1)}
                        disabled={isItemBusy || isUpdating}
                        className="flex h-9 w-9 items-center justify-center text-ink-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
                        aria-label={`Tăng số lượng ${item.productName}`}
                      >
                        <Icon icon={Plus} size={13} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => requestRemoveItem(item)}
                      disabled={isItemBusy || isUpdating}
                      className="hidden min-h-9 items-center gap-1.5 px-2 text-xs font-medium text-ink-2 hover:text-danger transition-colors sm:inline-flex disabled:opacity-40 cursor-pointer"
                      aria-label={`Xóa ${item.productName} khỏi giỏ hàng`}
                    >
                      <Icon icon={Trash2} size={14} />
                      <span>Xóa</span>
                    </button>
                  </div>
                </div>

                {/* Giá tiền & Nút xóa trên Mobile */}
                <div className="flex flex-col justify-between items-end text-right">
                  <div>
                    <p className="text-sm font-bold text-ink sm:text-base">
                      {formatVND(itemSubtotal)}
                    </p>
                    {item.soluong > 1 && (
                      <p className="text-[11px] text-ink-3">
                        {formatVND(itemPrice)} / chiếc
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => requestRemoveItem(item)}
                    disabled={isItemBusy || isUpdating}
                    className="inline-flex min-h-9 min-w-9 items-center justify-center text-ink-3 hover:text-danger sm:hidden transition-colors cursor-pointer"
                    aria-label={`Xóa ${item.productName} khỏi giỏ hàng`}
                  >
                    <Icon icon={Trash2} size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        {/* Tóm tắt đơn hàng (Sidebar) */}
        <aside
          aria-label="Tóm tắt đơn hàng"
          className="self-start rounded-xl border border-line bg-surface p-5 lg:sticky lg:top-24 space-y-5"
        >
          <h2 className="text-base font-bold text-ink">Tóm tắt đơn hàng</h2>

          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-2">Tạm tính ({cartCount} sản phẩm)</dt>
              <dd className="font-semibold text-ink">{formatVND(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-2">Phí vận chuyển</dt>
              <dd className="font-semibold text-success">
                {shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}
              </dd>
            </div>
          </dl>

          <div className="border-t border-line" />

          <div className="flex items-end justify-between">
            <div>
              <span className="text-sm font-semibold text-ink block">
                Tổng thanh toán
              </span>
              <span className="text-xs text-ink-3">Đã bao gồm VAT nếu có</span>
            </div>
            <span className="text-lg sm:text-xl font-bold text-brand">
              {formatVND(total)}
            </span>
          </div>

          <Button
            size="lg"
            variant="primary"
            className="w-full gap-2 py-3.5 shadow-sm font-bold text-sm"
            onClick={() => router.push("/checkout")}
            disabled={items.length === 0 || isUpdating}
          >
            <span>Tiến hành đặt hàng</span>
            <Icon icon={ArrowRight} size={16} />
          </Button>

          <div className="flex items-center justify-center gap-1.5 text-xs text-ink-3">
            <Icon icon={ShieldCheck} size={14} className="text-success" />
            <span>Bảo mật thanh toán & bảo hành chính hãng</span>
          </div>

          <Link
            href="/products"
            className="flex min-h-11 items-center justify-center text-sm font-medium text-ink-2 hover:text-ink transition-colors"
          >
            Tiếp tục mua sắm
          </Link>
        </aside>
      </div>

      <CartConfirmModal
        target={confirmTarget}
        isSubmitting={isClearing || activeItemId !== null}
        onCancel={() => {
          if (!isClearing && activeItemId === null) {
            setConfirmTarget(null);
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useState } from "react";
import { CartItem } from "@/types/cart";
import { formatVND } from "@/lib/formatters";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

interface CartViewProps {
  initialItems: CartItem[];
  shippingFee: number;
  discount: number;
}

export function CartView({
  initialItems,
  shippingFee,
  discount,
}: CartViewProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const total = Math.max(0, subtotal + shippingFee - discount);

  function updateQuantity(id: string, delta: number) {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item
      )
    );
  }

  function removeItem(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Giỏ hàng của bạn đang trống"
        description="Thêm sản phẩm từ danh mục để tiếp tục mua sắm."
        actionLabel="Tiếp tục mua sắm"
        onAction={() => router.push("/products")}
        className="min-h-[320px]"
      />
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section
        aria-label="Sản phẩm trong giỏ hàng"
        className="overflow-hidden rounded-xl border border-line bg-surface"
      >
        {items.map((item, index) => (
          <article
            key={item.id}
            className={cn(
              "grid grid-cols-[80px_minmax(0,1fr)_auto] gap-3 px-4 py-4 sm:grid-cols-[88px_minmax(0,1fr)_120px] sm:gap-4 sm:px-5",
              index > 0 && "border-t border-line"
            )}
          >
            <div className="relative h-20 w-20 overflow-hidden rounded-lg bg-canvas sm:h-24 sm:w-24">
              <Image
                src={item.image}
                alt={item.name}
                fill
                sizes="96px"
                className="object-contain p-2"
              />
            </div>

            <div className="min-w-0 py-1">
              <h2 className="truncate text-sm font-semibold text-ink sm:text-base">
                {item.name}
              </h2>
              <p className="mt-1 text-xs text-ink-2">{item.variant}</p>
              <p className="mt-1 hidden text-[11px] text-ink-3 sm:block">
                {item.sku}
              </p>

              {item.inStock ? (
                <p className="mt-2 inline-flex items-center gap-1 text-xs text-success">
                  <Check size={13} aria-hidden="true" />
                  Còn hàng
                </p>
              ) : (
                <p className="mt-2 text-xs text-danger">
                  {item.stockLabel || "Tạm hết hàng"}
                </p>
              )}

              <div className="mt-3 flex items-center gap-2">
                <div
                  className="inline-flex h-9 items-center rounded-md border border-line"
                  aria-label={`Số lượng ${item.name}`}
                >
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, -1)}
                    disabled={item.quantity <= 1}
                    className="flex h-9 w-9 items-center justify-center text-ink-2 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`Giảm số lượng ${item.name}`}
                  >
                    <Icon icon={Minus} size={13} />
                  </button>
                  <span
                    className="min-w-7 text-center text-sm font-medium"
                    aria-live="polite"
                  >
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, 1)}
                    className="flex h-9 w-9 items-center justify-center text-ink-2"
                    aria-label={`Tăng số lượng ${item.name}`}
                  >
                    <Icon icon={Plus} size={13} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="hidden min-h-9 items-center gap-1.5 px-2 text-xs text-ink-2 hover:text-danger sm:inline-flex"
                  aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                >
                  <Icon icon={Trash2} size={14} />
                  Xóa
                </button>
              </div>
            </div>

            <div className="text-right">
              <p className="text-sm font-semibold text-ink sm:text-base">
                {formatVND(item.price)}
              </p>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="mt-10 inline-flex min-h-11 min-w-11 items-center justify-center text-ink-3 sm:hidden"
                aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
              >
                <Icon icon={Trash2} size={17} />
              </button>
            </div>
          </article>
        ))}
      </section>

      <aside
        aria-label="Tóm tắt đơn hàng"
        className="self-start rounded-xl border border-line bg-surface p-5 lg:sticky lg:top-24"
      >
        <h2 className="text-base font-semibold text-ink">Tóm tắt đơn hàng</h2>

        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-2">
              Tạm tính ({items.reduce((sum, item) => sum + item.quantity, 0)}{" "}
              sản phẩm)
            </dt>
            <dd className="font-medium text-ink">{formatVND(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-2">Phí vận chuyển</dt>
            <dd className="font-medium text-ink">
              {shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}
            </dd>
          </div>
          {discount > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-ink-2">Giảm giá</dt>
              <dd className="font-medium text-danger">-{formatVND(discount)}</dd>
            </div>
          )}
        </dl>

        <div className="my-5 border-t border-line" />

        <div className="flex items-end justify-between">
          <span className="text-sm font-semibold text-ink">Tổng thanh toán</span>
          <span className="text-lg font-bold text-ink">{formatVND(total)}</span>
        </div>

        <Button
          size="lg"
          variant="primary"
          className="mt-5 w-full"
          onClick={() => router.push("/checkout")}
        >
          Tiến hành đặt hàng
        </Button>

        <Link
          href="/products"
          className="mt-2 flex min-h-11 items-center justify-center text-sm font-medium text-ink-2 hover:text-ink"
        >
          Tiếp tục mua sắm
        </Link>
      </aside>
    </div>
  );
}

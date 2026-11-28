import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { Container } from "@/components/layout/Container";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { CartView } from "@/components/cart/CartView";
import { getCartData } from "@/api/cart";

export const metadata: Metadata = {
  title: "Giỏ hàng – Phone Store",
  description:
    "Xem sản phẩm, cập nhật số lượng và kiểm tra tổng thanh toán trong giỏ hàng.",
};

interface CartPageProps {
  searchParams: Promise<{
    state?: string;
  }>;
}

function CartLoadingFallback() {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="rounded-xl border border-line bg-surface p-5">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="grid grid-cols-[80px_minmax(0,1fr)_80px] gap-3 py-4"
          >
            <Skeleton className="h-20 w-20 rounded-lg" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-2/3 rounded-md" />
              <Skeleton className="h-4 w-1/2 rounded-md" />
              <Skeleton className="h-8 w-32 rounded-md" />
            </div>
            <Skeleton className="h-5 w-20 justify-self-end rounded-md" />
          </div>
        ))}
      </div>
      <div className="h-72 rounded-xl border border-line bg-surface p-5">
        <Skeleton className="h-6 w-36 rounded-md" />
        <div className="mt-6 space-y-4">
          <Skeleton className="h-4 w-full rounded-md" />
          <Skeleton className="h-4 w-full rounded-md" />
          <Skeleton className="h-12 w-full rounded-md" />
        </div>
      </div>
    </div>
  );
}

async function CartContent({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const params = await searchParams;
  const state =
    params.state === "loading" ||
    params.state === "error" ||
    params.state === "empty"
      ? params.state
      : "default";

  if (state === "loading") {
    return <CartLoadingFallback />;
  }

  const cartRes = await getCartData({ state });

  if (!cartRes.ok) {
    return (
      <ErrorState
        title="Không thể tải giỏ hàng"
        message={cartRes.error}
        onRetry={() => {
          if (typeof window !== "undefined") window.location.reload();
        }}
      />
    );
  }

  return (
    <CartView
      initialItems={cartRes.data.items}
      shippingFee={cartRes.data.shippingFee}
      discount={cartRes.data.discount}
    />
  );
}

export default function CartPage({ searchParams }: CartPageProps) {
  return (
    <AppShell cartItemCount={3}>
      <Container size="xl" className="py-6 sm:py-8">
        <div className="mb-5 flex items-start justify-between gap-4 sm:mb-7">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              Giỏ hàng
            </h1>
            <p className="mt-1 text-sm text-ink-2">3 sản phẩm</p>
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

        <CartContent searchParams={searchParams} />
      </Container>
    </AppShell>
  );
}

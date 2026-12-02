"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ExternalLink, Loader2, LogIn, ShoppingBag } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import {
  fetchCheckoutDiscountsApi,
  fetchCheckoutInfoApi,
  submitCheckoutApi,
} from "@/api/payment";
import {
  clearBuyNowItem,
  clearPendingOrderSnapshot,
  combineFullName,
  estimateDirectShippingFee,
  evaluateDiscountEligibility,
  normalizePaymentMethod,
  readBuyNowItem,
  saveLatestCodOrderSnapshot,
  savePendingOrderSnapshot,
  splitVietnameseFullName,
  validateCheckoutForm,
} from "@/lib/checkout-storage";
import { formatCartItemVariant, type CartItemResponse } from "@/types/cart";
import type {
  CheckoutFormErrors,
  CheckoutFormValues,
  CheckoutRequestPayload,
  DiscountItem,
  PaymentMethod,
  PendingOrderSnapshot,
} from "@/types/checkout";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { CheckoutHeader } from "@/components/checkout/CheckoutHeader";
import { CheckoutShippingForm } from "@/components/checkout/CheckoutShippingForm";
import { CheckoutOrderSummary } from "@/components/checkout/CheckoutOrderSummary";

const INITIAL_FORM_VALUES: CheckoutFormValues = {
  city: "",
  firstName: "",
  lastName: "",
  district: "",
  streetName: "",
  email: "",
  phone: "",
  note: "",
};

const emptySubscribe = () => () => {};

/**
 * Main client container for /checkout:
 * - Supports both Cart checkout and direct "Mua ngay" (?mode=buy-now)
 * - Loads prefilled shipping info and active discounts (plus cart when not in direct mode)
 * - Handles validation, live discount calculation, double-submit guard
 * - Redirects to payment gateway (MoMo/VNPay) or /order-confirmation (COD)
 */
export function CheckoutView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { auth, isAppLoading } = useAuth();
  const { cart, isLoading: isCartLoading, refreshCart } = useCart();

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isDirectMode = searchParams.get("mode") === "buy-now";
  const buyNowItem = useMemo(() => {
    if (!isClient || !isDirectMode) return null;
    return readBuyNowItem();
  }, [isClient, isDirectMode]);

  const [formValues, setFormValues] = useState<CheckoutFormValues>(INITIAL_FORM_VALUES);
  const [formErrors, setFormErrors] = useState<CheckoutFormErrors>({});
  const [savedAddressId, setSavedAddressId] = useState<number | null>(null);
  const [savedAddressIdKh, setSavedAddressIdKh] = useState<number | null>(null);
  const [isPrefilled, setIsPrefilled] = useState(false);

  const [discounts, setDiscounts] = useState<DiscountItem[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [hasLoadedData, setHasLoadedData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [selectedDiscount, setSelectedDiscount] = useState<DiscountItem | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("MOMO");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [redirectingGateway, setRedirectingGateway] = useState<{
    url: string;
    codeCart: string;
    method: PaymentMethod;
  } | null>(null);

  const hasLoadedRef = useRef(false);
  const submitLockRef = useRef(false);

  const loadCheckoutData = useCallback(async () => {
    setIsDataLoading(true);
    setDataError(null);
    try {
      const [infoRes, discountsRes] = await Promise.all([
        fetchCheckoutInfoApi(),
        fetchCheckoutDiscountsApi(),
        ...(isDirectMode ? [] : [refreshCart()]),
      ]);

      if (infoRes.ok && infoRes.data) {
        const info = infoRes.data;
        const { lastName, firstName } = splitVietnameseFullName(
          info.hoVaTen || auth.user?.fullName || ""
        );
        setSavedAddressId(info.id ?? null);
        setSavedAddressIdKh(info.idKh ?? null);
        setIsPrefilled(
          Boolean(info.hoVaTen || info.streetName || info.soDienThoai)
        );
        setFormValues({
          city: info.city || "",
          firstName,
          lastName,
          district: info.district || "",
          streetName: info.streetName || "",
          email: info.email || auth.user?.email || "",
          phone: info.soDienThoai || auth.user?.phone || "",
          note: info.note || "",
        });
      } else if (auth.user) {
        const { lastName, firstName } = splitVietnameseFullName(
          auth.user.fullName
        );
        setFormValues((prev) => ({
          ...prev,
          firstName: prev.firstName || firstName,
          lastName: prev.lastName || lastName,
          email: prev.email || auth.user?.email || "",
          phone: prev.phone || auth.user?.phone || "",
        }));
      }

      if (discountsRes.ok) {
        setDiscounts(discountsRes.data);
      } else if (!infoRes.ok) {
        setDataError(
          infoRes.error || "Không thể tải dữ liệu thanh toán. Vui lòng thử lại."
        );
      }
    } catch {
      setDataError("Đã xảy ra lỗi khi tải dữ liệu thanh toán.");
    } finally {
      setIsDataLoading(false);
      setHasLoadedData(true);
    }
  }, [auth.user, isDirectMode, refreshCart]);

  useEffect(() => {
    if (isAppLoading || !auth.isAuthenticated) return;
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    loadCheckoutData();
  }, [isAppLoading, auth.isAuthenticated, loadCheckoutData]);

  const directItems: CartItemResponse[] = useMemo(() => {
    if (!isDirectMode || !buyNowItem) return [];
    return [
      {
        id: buyNowItem.maPhienBanSp,
        cartId: 0,
        maPhienBanSp: buyNowItem.maPhienBanSp,
        soluong: buyNowItem.soluong,
        productId: buyNowItem.productId,
        productName: buyNowItem.productName,
        image: buyNowItem.image,
        price: buyNowItem.price,
        ramLabel: buyNowItem.ramLabel,
        romLabel: buyNowItem.romLabel,
        colorName: buyNowItem.colorName,
        subtotal: buyNowItem.price * buyNowItem.soluong,
      },
    ];
  }, [isDirectMode, buyNowItem]);

  const items = isDirectMode ? directItems : cart?.items || [];
  const subtotal = isDirectMode
    ? buyNowItem
      ? buyNowItem.price * buyNowItem.soluong
      : 0
    : cart?.totalPrice ?? 0;

  const effectiveSelectedDiscount = useMemo(() => {
    if (!selectedDiscount) return null;
    const { eligible } = evaluateDiscountEligibility(selectedDiscount, subtotal);
    return eligible ? selectedDiscount : null;
  }, [selectedDiscount, subtotal]);

  const discountAmount = useMemo(() => {
    if (!effectiveSelectedDiscount) return 0;
    return Math.min(
      subtotal,
      Math.max(0, effectiveSelectedDiscount.discountAmount || 0)
    );
  }, [effectiveSelectedDiscount, subtotal]);

  const baseShippingFee = useMemo(() => {
    if (isDirectMode) {
      if (!buyNowItem) return 0;
      const afterDiscount = Math.max(0, subtotal - discountAmount);
      return estimateDirectShippingFee(afterDiscount);
    }
    return cart?.feeShip ?? 0;
  }, [isDirectMode, buyNowItem, subtotal, discountAmount, cart?.feeShip]);

  const finalTotal = useMemo(() => {
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    return afterDiscount + baseShippingFee;
  }, [subtotal, discountAmount, baseShippingFee]);

  const handleFieldChange = useCallback(
    (field: keyof CheckoutFormValues, value: string) => {
      setFormValues((prev) => ({ ...prev, [field]: value }));
      setFormErrors((prev) => {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
      if (submitError) setSubmitError(null);
    },
    [submitError]
  );

  const handleSubmit = async () => {
    if (submitLockRef.current || isSubmitting) return;
    if (isDirectMode) {
      if (!buyNowItem) return;
    } else if (!cart || items.length === 0) {
      return;
    }

    const errors = validateCheckoutForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setSubmitError("Vui lòng kiểm tra lại các trường thông tin giao hàng bắt buộc.");
      const firstErrorKey = Object.keys(errors)[0];
      const el = document.getElementById(`checkout-${firstErrorKey}`);
      el?.focus();
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    const fullName = combineFullName(formValues.lastName, formValues.firstName);

    const payload: CheckoutRequestPayload =
      isDirectMode && buyNowItem
        ? {
            infoAddress: {
              id: savedAddressId,
              idKh: savedAddressIdKh ?? cart?.idkh ?? null,
              hoVaTen: fullName,
              email: formValues.email.trim(),
              soDienThoai: formValues.phone.trim(),
              streetName: formValues.streetName.trim(),
              district: formValues.district.trim(),
              city: formValues.city.trim(),
              country: "Việt Nam",
              note: formValues.note.trim(),
            },
            paymentMethod,
            codeDiscount: effectiveSelectedDiscount
              ? effectiveSelectedDiscount.code
              : "",
            direct: true,
            cartItemRequest: {
              maPhienBanSp: buyNowItem.maPhienBanSp,
              soluong: buyNowItem.soluong,
            },
          }
        : {
            infoAddress: {
              id: savedAddressId,
              idKh: cart?.idkh ?? savedAddressIdKh ?? null,
              hoVaTen: fullName,
              email: formValues.email.trim(),
              soDienThoai: formValues.phone.trim(),
              streetName: formValues.streetName.trim(),
              district: formValues.district.trim(),
              city: formValues.city.trim(),
              country: "Việt Nam",
              note: formValues.note.trim(),
            },
            cartRequest: {
              id: cart!.id,
              idkh: cart!.idkh,
            },
            paymentMethod,
            codeDiscount: effectiveSelectedDiscount
              ? effectiveSelectedDiscount.code
              : "",
            direct: false,
            cartItemRequest: null,
          };

    try {
      const response = await submitCheckoutApi(payload);

      if (!response.ok) {
        setSubmitError(response.error);
        submitLockRef.current = false;
        setIsSubmitting(false);
        return;
      }

      const data = response.data;
      const nowIso = new Date().toISOString();
      const expiresIso = data.paymentUrl
        ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
        : undefined;

      const snapshot: PendingOrderSnapshot = {
        orderId: data.orderId,
        codeCart: data.codeCart || "",
        paymentMethod: normalizePaymentMethod(data.paymentMethod || paymentMethod),
        totalAmount: Number(data.totalAmount ?? finalTotal),
        subtotal,
        shippingFee: baseShippingFee,
        discountAmount,
        discountCode: effectiveSelectedDiscount?.code || "",
        shippingInfo: {
          hoVaTen: fullName,
          email: formValues.email.trim(),
          soDienThoai: formValues.phone.trim(),
          streetName: formValues.streetName.trim(),
          district: formValues.district.trim(),
          city: formValues.city.trim(),
          note: formValues.note.trim(),
        },
        items: items.map((item) => ({
          id: item.id,
          maPhienBanSp: item.maPhienBanSp,
          productName: item.productName || "Thiết bị công nghệ",
          variantLabel: formatCartItemVariant(item),
          image: item.image || "/images/placeholder-phone.webp",
          price: item.price ?? 0,
          quantity: item.soluong,
          subtotal: item.subtotal ?? (item.price ?? 0) * item.soluong,
        })),
        createdAt: nowIso,
        expiresAt: expiresIso,
      };

      if (isDirectMode) {
        clearBuyNowItem();
      } else {
        await refreshCart();
      }

      if (data.paymentUrl) {
        savePendingOrderSnapshot(snapshot);
        setRedirectingGateway({
          url: data.paymentUrl,
          codeCart: data.codeCart,
          method: snapshot.paymentMethod,
        });

        window.setTimeout(() => {
          window.location.assign(data.paymentUrl as string);
        }, 650);
        return;
      }

      // COD or immediate completion
      clearPendingOrderSnapshot();
      saveLatestCodOrderSnapshot(snapshot);
      const query = new URLSearchParams({
        orderId: String(data.orderId),
        method: snapshot.paymentMethod,
      });
      if (data.codeCart) {
        query.set("codeCart", data.codeCart);
      }
      router.push(`/order-confirmation?${query.toString()}`);
    } catch {
      setSubmitError("Không thể kết nối tới máy chủ thanh toán. Vui lòng thử lại.");
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const directBackHref = buyNowItem?.productSlug
    ? `/products/${buyNowItem.productSlug}`
    : "/products";

  // 1. Loading state
  const isWaitingForCheckoutData = isDirectMode
    ? !isClient || (auth.isAuthenticated && isDataLoading && !hasLoadedData)
    : auth.isAuthenticated && (isDataLoading || isCartLoading) && !cart;

  if (isAppLoading || isWaitingForCheckoutData) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-line bg-surface p-6 space-y-3">
          <Skeleton className="h-6 w-48 mx-auto rounded-full" />
          <Skeleton className="h-9 w-40 mx-auto" />
          <Skeleton className="h-4 w-56 mx-auto" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="rounded-xl border border-line bg-surface p-6 space-y-4">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-11 w-full" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
          <div className="rounded-xl border border-line bg-surface p-6 space-y-4">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated state
  if (!auth.isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-8 sm:p-10 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-tech-soft text-tech">
          <Icon icon={LogIn} size={28} />
        </div>
        <h1 className="text-xl font-bold text-ink">
          Vui lòng đăng nhập để thanh toán
        </h1>
        <p className="mt-2 text-sm text-ink-2 leading-relaxed">
          Đăng nhập tài khoản Phone Store để điền sẵn thông tin giao hàng, áp dụng mã giảm giá và theo dõi đơn hàng trực tuyến.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
          <Button
            variant="primary"
            size="lg"
            onClick={() =>
              router.push(
                isDirectMode
                  ? "/login?redirect=/checkout?mode=buy-now"
                  : "/login?redirect=/checkout"
              )
            }
            className="bg-tech hover:bg-tech-hover text-ink-inverse gap-2"
          >
            <Icon icon={LogIn} size={16} />
            <span>Đăng nhập ngay</span>
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => router.push(isDirectMode ? directBackHref : "/cart")}
          >
            {isDirectMode ? "Quay lại sản phẩm" : "Quay lại giỏ hàng"}
          </Button>
        </div>
      </div>
    );
  }

  // 3. Empty state
  if (items.length === 0 && !redirectingGateway) {
    return (
      <div className="space-y-6">
        <CheckoutHeader
          itemCount={0}
          isDirect={isDirectMode}
          backHref={directBackHref}
        />
        <EmptyState
          icon={ShoppingBag}
          title={
            isDirectMode
              ? "Không tìm thấy sản phẩm mua ngay"
              : "Chưa có sản phẩm nào để thanh toán"
          }
          description={
            isDirectMode
              ? "Phiên mua ngay đã hết hạn hoặc chưa có sản phẩm được chọn. Vui lòng chọn lại sản phẩm để tiếp tục."
              : "Giỏ hàng của bạn hiện đang trống. Hãy chọn thiết bị công nghệ yêu thích trước khi tiến hành thanh toán."
          }
          actionLabel="Khám phá sản phẩm"
          onAction={() => router.push("/products")}
          className="min-h-[320px] rounded-2xl border border-line bg-surface p-8"
        />
      </div>
    );
  }

  const totalItemCount = isDirectMode
    ? buyNowItem?.soluong ?? 0
    : cart?.totalItems;

  return (
    <div className="space-y-6">
      <CheckoutHeader
        itemCount={totalItemCount}
        isDirect={isDirectMode}
        backHref={directBackHref}
      />

      {dataError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-checkout-error/40 bg-checkout-error-soft px-4 py-3 text-sm text-checkout-error"
        >
          <div className="flex items-center gap-2">
            <Icon icon={AlertCircle} size={16} />
            <span>{dataError}</span>
          </div>
          <Button size="sm" variant="secondary" onClick={loadCheckoutData}>
            Thử lại
          </Button>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-checkout-error/40 bg-checkout-error-soft px-4 py-3.5 text-sm font-medium text-checkout-error"
        >
          <Icon icon={AlertCircle} size={18} className="shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start">
        <CheckoutShippingForm
          values={formValues}
          errors={formErrors}
          isPrefilled={isPrefilled}
          disabled={isSubmitting}
          onChange={handleFieldChange}
        />

        <CheckoutOrderSummary
          items={items}
          subtotal={subtotal}
          shippingFee={baseShippingFee}
          discounts={discounts}
          discountsLoading={isDataLoading}
          selectedDiscount={effectiveSelectedDiscount}
          discountAmount={discountAmount}
          finalTotal={finalTotal}
          paymentMethod={paymentMethod}
          isSubmitting={isSubmitting}
          isDirect={isDirectMode}
          backHref={directBackHref}
          onSelectDiscount={setSelectedDiscount}
          onSelectPaymentMethod={setPaymentMethod}
          onSubmit={handleSubmit}
        />
      </div>

      {/* Redirecting overlay for MoMo / VNPay */}
      {redirectingGateway && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="redirect-gateway-title"
          className="fixed inset-0 z-[1300] flex items-center justify-center bg-canvas/85 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-7 text-center shadow-xl space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-tech-soft text-tech">
              <Loader2 size={28} className="animate-spin" aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <h2
                id="redirect-gateway-title"
                className="text-lg font-bold text-ink"
              >
                Đang chuyển hướng tới cổng thanh toán...
              </h2>
              <p className="text-sm text-ink-2 leading-relaxed">
                Đơn hàng{" "}
                <span className="font-mono font-semibold text-ink">
                  {redirectingGateway.codeCart}
                </span>{" "}
                đã được khởi tạo. Vui lòng hoàn tất thanh toán qua{" "}
                <strong className="font-semibold text-tech">
                  {redirectingGateway.method}
                </strong>{" "}
                trong vòng 15 phút.
              </p>
            </div>

            <a
              href={redirectingGateway.url}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-tech px-4 py-2.5 text-sm font-semibold text-ink-inverse hover:bg-tech-hover transition-colors"
            >
              <span>Chuyển ngay nếu trình duyệt không tự mở</span>
              <Icon icon={ExternalLink} size={15} />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

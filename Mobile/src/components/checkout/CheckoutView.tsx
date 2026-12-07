import React, {
  ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import {
  AlertCircle,
  ExternalLink,
  Lock,
  LogIn,
  ShoppingBag,
} from "lucide-react-native";
import axiosClient from "@/api/axiosClient";
import {
  fetchCheckoutDiscountsApi,
  fetchCheckoutInfoApi,
  submitCheckoutApi,
} from "@/api/payment";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { formatVND } from "@/lib/formatters";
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
  BuyNowCheckoutItem,
  CheckoutFormErrors,
  CheckoutFormValues,
  CheckoutRequestPayload,
  DiscountItem,
  PaymentMethod,
  PendingOrderSnapshot,
} from "@/types/checkout";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { CheckoutHeader } from "@/components/checkout/CheckoutHeader";
import { CheckoutShippingForm } from "@/components/checkout/CheckoutShippingForm";
import {
  CheckoutOrderSummary,
  getCheckoutSubmitLabel,
} from "@/components/checkout/CheckoutOrderSummary";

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

function firstString(val: string | string[] | undefined): string | undefined {
  if (Array.isArray(val)) return val[0];
  return typeof val === "string" ? val : undefined;
}

function parsePositiveNumber(val: string | undefined): number | undefined {
  if (!val) return undefined;
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : undefined;
}

function parseNonNegativeNumber(val: string | undefined): number | undefined {
  if (!val) return undefined;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

export function CheckoutView() {
  const router = useRouter();
  const params = useLocalSearchParams<Record<string, string | string[]>>();
  const { auth, isAppLoading } = useAuth();
  const { cart, isLoading: isCartLoading, refreshCart } = useCart();

  const rawMode = (firstString(params.mode) || "").toLowerCase();
  const rawDirect = (firstString(params.direct) || "").toLowerCase();
  const isDirectMode =
    rawMode === "buy_now" ||
    rawMode === "buy-now" ||
    rawDirect === "true" ||
    rawDirect === "1";

  const paramVariantId = parsePositiveNumber(
    firstString(params.maPhienBanSp) ?? firstString(params.variantId)
  );
  const paramQuantity =
    parsePositiveNumber(
      firstString(params.soluong) ?? firstString(params.quantity)
    ) ?? 1;
  const paramProductId = parsePositiveNumber(firstString(params.productId));
  const paramProductName = firstString(params.productName);
  const paramProductSlug =
    firstString(params.productSlug) ?? firstString(params.slug);
  const paramImage = firstString(params.image);
  const paramPrice = parseNonNegativeNumber(firstString(params.price));
  const paramRamLabel = firstString(params.ramLabel);
  const paramRomLabel = firstString(params.romLabel);
  const paramColorName = firstString(params.colorName);
  const paramStockQty = parseNonNegativeNumber(
    firstString(params.stockQuantity)
  );

  const [buyNowItem, setBuyNowItem] = useState<BuyNowCheckoutItem | null>(null);
  const [isBuyNowReady, setIsBuyNowReady] = useState<boolean>(!isDirectMode);

  const [formValues, setFormValues] =
    useState<CheckoutFormValues>(INITIAL_FORM_VALUES);
  const [formErrors, setFormErrors] = useState<CheckoutFormErrors>({});
  const [savedAddressId, setSavedAddressId] = useState<number | null>(null);
  const [savedAddressIdKh, setSavedAddressIdKh] = useState<number | null>(null);
  const [isPrefilled, setIsPrefilled] = useState(false);

  const [discounts, setDiscounts] = useState<DiscountItem[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [hasLoadedData, setHasLoadedData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [selectedDiscount, setSelectedDiscount] = useState<DiscountItem | null>(
    null
  );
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
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const formContainerYRef = useRef(0);
  const fieldYRef = useRef<Partial<Record<keyof CheckoutFormValues, number>>>(
    {}
  );

  // Resolve Buy Now item from route params and/or AsyncStorage (or product API fallback)
  useEffect(() => {
    if (!isDirectMode) {
      setBuyNowItem(null);
      setIsBuyNowReady(true);
      return;
    }

    let cancelled = false;
    setIsBuyNowReady(false);

    void (async () => {
      try {
        const stored = await readBuyNowItem();
        if (cancelled) return;

        if (paramVariantId) {
          if (paramProductName && paramPrice !== undefined) {
            const matchingStored =
              stored && stored.maPhienBanSp === paramVariantId ? stored : null;
            setBuyNowItem({
              maPhienBanSp: paramVariantId,
              soluong: paramQuantity,
              productId: paramProductId ?? matchingStored?.productId,
              productName: paramProductName,
              productSlug: paramProductSlug ?? matchingStored?.productSlug,
              image: paramImage ?? matchingStored?.image ?? "",
              price: paramPrice,
              ramLabel: paramRamLabel ?? matchingStored?.ramLabel,
              romLabel: paramRomLabel ?? matchingStored?.romLabel,
              colorName: paramColorName ?? matchingStored?.colorName,
              stockQuantity: paramStockQty ?? matchingStored?.stockQuantity,
            });
            setIsBuyNowReady(true);
            return;
          }

          if (stored && stored.maPhienBanSp === paramVariantId) {
            setBuyNowItem({
              ...stored,
              soluong: paramQuantity || stored.soluong,
            });
            setIsBuyNowReady(true);
            return;
          }

          if (paramProductSlug) {
            try {
              const res = await axiosClient.get<Record<string, unknown>>(
                `products/${encodeURIComponent(paramProductSlug)}`
              );
              if (cancelled) return;
              const raw = res.data || {};
              const rawVariants = Array.isArray(raw.variants)
                ? (raw.variants as Array<Record<string, unknown>>)
                : [];
              const matched = rawVariants.find(
                (v) => Number(v.maPhienBanSP ?? v.id) === paramVariantId
              );
              if (matched) {
                setBuyNowItem({
                  maPhienBanSp: paramVariantId,
                  soluong: paramQuantity,
                  productId: Number(raw.id) || paramProductId,
                  productName: String(
                    raw.name || raw.tenSanPham || "Sản phẩm"
                  ),
                  productSlug: paramProductSlug,
                  image: String(
                    matched.image || raw.image || raw.hinhAnh || ""
                  ),
                  price: Number(
                    matched.price ?? matched.priceSale ?? raw.price ?? 0
                  ),
                  ramLabel: matched.ramLabel
                    ? String(matched.ramLabel)
                    : undefined,
                  romLabel: matched.romLabel
                    ? String(matched.romLabel)
                    : undefined,
                  colorName: matched.colorName
                    ? String(matched.colorName)
                    : undefined,
                  stockQuantity:
                    matched.stockQuantity !== undefined
                      ? Number(matched.stockQuantity)
                      : undefined,
                });
                setIsBuyNowReady(true);
                return;
              }
            } catch {
              // Fall through to null if product lookup fails
            }
          }
        }

        setBuyNowItem(stored);
      } finally {
        if (!cancelled) {
          setIsBuyNowReady(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    isDirectMode,
    paramVariantId,
    paramQuantity,
    paramProductId,
    paramProductName,
    paramProductSlug,
    paramImage,
    paramPrice,
    paramRamLabel,
    paramRomLabel,
    paramColorName,
    paramStockQty,
  ]);

  const loadCheckoutData = useCallback(async () => {
    setIsDataLoading(true);
    setDataError(null);
    try {
      const infoPromise = fetchCheckoutInfoApi();
      const discountsPromise = fetchCheckoutDiscountsApi();
      const cartPromise = isDirectMode ? Promise.resolve(null) : refreshCart();

      const [infoRes, discountsRes] = await Promise.all([
        infoPromise,
        discountsPromise,
        cartPromise,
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
    void loadCheckoutData();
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

  const handleFieldLayout = useCallback(
    (field: keyof CheckoutFormValues, y: number) => {
      fieldYRef.current[field] = y;
    },
    []
  );

  const openPaymentUrl = useCallback(async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      try {
        await Linking.openURL(url);
      } catch {
        // User can still reopen from PaymentResultView
      }
    }
  }, []);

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
      setSubmitError(
        "Vui lòng kiểm tra lại các trường thông tin giao hàng bắt buộc."
      );
      const firstErrorKey = Object.keys(errors)[0] as keyof CheckoutFormValues;
      const fieldY = fieldYRef.current[firstErrorKey] ?? 0;
      scrollViewRef.current?.scrollTo({
        y: Math.max(0, formContainerYRef.current + fieldY - 16),
        animated: true,
      });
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
        paymentMethod: normalizePaymentMethod(
          data.paymentMethod || paymentMethod
        ),
        totalAmount: Number(data.totalAmount ?? finalTotal),
        subtotal,
        shippingFee: baseShippingFee,
        discountAmount,
        discountCode: effectiveSelectedDiscount?.code || "",
        isDirect: isDirectMode,
        paymentUrl: data.paymentUrl ?? null,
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
          image: item.image || "",
          price: item.price ?? 0,
          quantity: item.soluong,
          subtotal: item.subtotal ?? (item.price ?? 0) * item.soluong,
        })),
        createdAt: nowIso,
        expiresAt: expiresIso,
      };

      if (isDirectMode) {
        await clearBuyNowItem();
      } else {
        await refreshCart();
      }

      if (data.paymentUrl) {
        await savePendingOrderSnapshot(snapshot);
        setRedirectingGateway({
          url: data.paymentUrl,
          codeCart: data.codeCart,
          method: snapshot.paymentMethod,
        });

        await openPaymentUrl(data.paymentUrl);

        setRedirectingGateway(null);
        router.replace({
          pathname: "/payment/result" as never,
          params: {
            codeCart: data.codeCart || "",
            method: snapshot.paymentMethod,
          },
        });
        return;
      }

      await clearPendingOrderSnapshot();
      await saveLatestCodOrderSnapshot(snapshot);

      router.replace({
        pathname: "/order-confirmation" as never,
        params: {
          orderId: String(data.orderId),
          method: snapshot.paymentMethod,
          ...(data.codeCart ? { codeCart: data.codeCart } : {}),
        },
      });
    } catch {
      setSubmitError(
        "Không thể kết nối tới máy chủ thanh toán. Vui lòng thử lại."
      );
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleBackToSource = () => {
    if (isDirectMode) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)/products");
      }
      return;
    }
    router.replace("/(tabs)/cart");
  };

  // 1. Loading state
  const isWaitingForCheckoutData = isDirectMode
    ? !isBuyNowReady || (auth.isAuthenticated && isDataLoading && !hasLoadedData)
    : auth.isAuthenticated && (isDataLoading || isCartLoading) && !cart;

  if (isAppLoading || isWaitingForCheckoutData) {
    return (
      <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
        <CheckoutHeader isDirect={isDirectMode} onBack={handleBackToSource} />
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, gap: 16 }}
        >
          <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-12 w-full" />
            <View className="flex-row gap-3">
              <Skeleton className="h-12 flex-1" />
              <Skeleton className="h-12 flex-1" />
            </View>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </View>
          <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // 2. Unauthenticated state
  if (!auth.isAuthenticated) {
    return (
      <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
        <CheckoutHeader isDirect={isDirectMode} onBack={handleBackToSource} />
        <View className="flex-1 items-center justify-center px-4">
          <View className="w-full max-w-[440px] rounded-2xl border border-line bg-surface p-6 items-center gap-4">
            <View className="w-16 h-16 rounded-full bg-tech-soft items-center justify-center">
              <LogIn size={28} color="#0284C7" />
            </View>
            <Text className="text-xl font-bold text-ink text-center">
              Vui lòng đăng nhập để thanh toán
            </Text>
            <Text className="text-sm text-ink-2 text-center leading-5">
              Đăng nhập tài khoản Phone Store để điền sẵn thông tin giao hàng,
              áp dụng mã giảm giá và theo dõi đơn hàng trực tuyến.
            </Text>

            <View className="w-full gap-2.5 pt-1">
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/(auth)/login",
                    params: {
                      next: isDirectMode
                        ? "/checkout?mode=buy_now"
                        : "/checkout",
                    },
                  })
                }
                accessibilityRole="button"
                className="min-h-[46px] rounded-xl bg-tech px-5 py-3 flex-row items-center justify-center gap-2 active:bg-tech-hover"
              >
                <LogIn size={16} color="#FFFFFF" />
                <Text className="text-sm font-bold text-ink-inverse">
                  Đăng nhập ngay
                </Text>
              </Pressable>

              <Pressable
                onPress={handleBackToSource}
                accessibilityRole="button"
                className="min-h-[44px] rounded-xl border border-line bg-surface px-5 py-2.5 items-center justify-center active:bg-surface-subtle"
              >
                <Text className="text-sm font-semibold text-ink">
                  {isDirectMode ? "Quay lại sản phẩm" : "Quay lại giỏ hàng"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // 3. Empty state
  if (items.length === 0 && !redirectingGateway) {
    return (
      <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
        <CheckoutHeader
          itemCount={0}
          isDirect={isDirectMode}
          onBack={handleBackToSource}
        />
        <View className="flex-1 px-4 justify-center">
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
            onAction={() => router.replace("/(tabs)/products")}
          />
        </View>
      </SafeAreaView>
    );
  }

  const totalItemCount = isDirectMode
    ? buyNowItem?.soluong ?? 0
    : cart?.totalItems;
  const submitLabel = getCheckoutSubmitLabel(paymentMethod);

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          ref={scrollViewRef}
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24, gap: 14 }}
        >
          <CheckoutHeader
            itemCount={totalItemCount}
            isDirect={isDirectMode}
            onBack={handleBackToSource}
          />

          <View className="px-4 gap-4">
            {dataError ? (
              <View className="rounded-xl border border-checkout-error/40 bg-checkout-error-soft px-4 py-3 flex-row items-center justify-between gap-3">
                <View className="flex-row items-center gap-2 flex-1">
                  <AlertCircle size={16} color="#DC2626" />
                  <Text className="flex-1 text-xs font-medium text-checkout-error">
                    {dataError}
                  </Text>
                </View>
                <Pressable
                  onPress={() => void loadCheckoutData()}
                  accessibilityRole="button"
                  className="rounded-lg border border-line bg-surface px-3 py-1.5"
                >
                  <Text className="text-xs font-semibold text-ink">
                    Thử lại
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {submitError ? (
              <View className="rounded-xl border border-checkout-error/40 bg-checkout-error-soft px-4 py-3 flex-row items-start gap-2.5">
                <View className="mt-0.5">
                  <AlertCircle size={17} color="#DC2626" />
                </View>
                <Text className="flex-1 text-sm font-medium text-checkout-error leading-5">
                  {submitError}
                </Text>
              </View>
            ) : null}

            <View
              onLayout={(e) => {
                formContainerYRef.current = e.nativeEvent.layout.y;
              }}
            >
              <CheckoutShippingForm
                values={formValues}
                errors={formErrors}
                isPrefilled={isPrefilled}
                disabled={isSubmitting}
                onChange={handleFieldChange}
                onFieldLayout={handleFieldLayout}
              />
            </View>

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
              showInlineSubmit={false}
              onEditSource={handleBackToSource}
              onSelectDiscount={setSelectedDiscount}
              onSelectPaymentMethod={setPaymentMethod}
            />
          </View>
        </ScrollView>

        {/* Sticky Bottom Checkout Bar */}
        <View className="border-t border-line bg-surface px-4 py-3 gap-2.5">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-medium text-ink-2">
              Tổng thanh toán
            </Text>
            <Text className="text-lg font-bold text-tech">
              {formatVND(finalTotal)}
            </Text>
          </View>

          <Pressable
            disabled={isSubmitting || items.length === 0}
            onPress={() => void handleSubmit()}
            accessibilityRole="button"
            accessibilityState={{ disabled: isSubmitting || items.length === 0 }}
            className={`min-h-[48px] rounded-xl bg-tech px-5 py-3 flex-row items-center justify-center gap-2 ${
              isSubmitting || items.length === 0
                ? "opacity-60"
                : "active:bg-tech-hover"
            }`}
          >
            {isSubmitting ? (
              <>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text className="text-base font-bold text-ink-inverse">
                  Đang xử lý đơn hàng...
                </Text>
              </>
            ) : (
              <>
                <Lock size={16} color="#FFFFFF" strokeWidth={2.2} />
                <Text className="text-base font-bold text-ink-inverse">
                  {submitLabel}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Redirecting modal for MoMo / VNPay */}
      <Modal
        visible={Boolean(redirectingGateway)}
        transparent
        animationType="fade"
      >
        <View className="flex-1 items-center justify-center bg-ink/55 px-4">
          <View className="w-full max-w-[400px] rounded-2xl border border-line bg-surface p-6 items-center gap-4">
            <View className="w-14 h-14 rounded-full bg-tech-soft items-center justify-center">
              <ActivityIndicator size="large" color="#0284C7" />
            </View>

            <View className="items-center gap-1.5">
              <Text className="text-lg font-bold text-ink text-center">
                Đang mở cổng thanh toán...
              </Text>
              {redirectingGateway ? (
                <Text className="text-sm text-ink-2 text-center leading-5">
                  Đơn hàng{" "}
                  <Text className="font-mono font-semibold text-ink">
                    {redirectingGateway.codeCart}
                  </Text>{" "}
                  đã được khởi tạo. Vui lòng hoàn tất thanh toán qua{" "}
                  <Text className="font-semibold text-tech">
                    {redirectingGateway.method}
                  </Text>{" "}
                  trong vòng 15 phút.
                </Text>
              ) : null}
            </View>

            {redirectingGateway ? (
              <Pressable
                onPress={() => void openPaymentUrl(redirectingGateway.url)}
                accessibilityRole="button"
                className="min-h-[44px] w-full rounded-xl bg-tech px-4 py-2.5 flex-row items-center justify-center gap-2 active:bg-tech-hover"
              >
                <Text className="text-sm font-bold text-ink-inverse">
                  Mở lại cổng thanh toán
                </Text>
                <ExternalLink size={15} color="#FFFFFF" />
              </Pressable>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

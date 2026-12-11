import React, { useCallback, useEffect, useState } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  CreditCard,
  FileText,
  MapPin,
  MessageSquareWarning,
  Package,
  Phone,
  Receipt,
  Smartphone,
  Star,
  User,
} from "lucide-react-native";
import { AuthAlert } from "@/components/auth";
import { Badge } from "@/components/ui/Badge";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { CancelOrderModal, OrderReviewModal } from "@/components/orders";
import { getCustomerOrderDetailApi } from "@/api/customer-orders";
import { fetchExistingCustomerCommentApi } from "@/api/customer-comments";
import { useAuth } from "@/context/AuthContext";
import { formatVND } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";
import {
  formatOrderDateTime,
  formatVariantLabel,
  getOrderStatusMeta,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
  type CustomerOrderDetail,
  type CustomerOrderItem,
  type CustomerOrderSummary,
} from "@/types/customer-order";

function OrderItemThumb({ thumbnail }: { thumbnail?: string | null }) {
  const [imgError, setImgError] = useState(false);
  const uri = resolveMediaUrl(thumbnail, "/images/phones");

  if (uri && !imgError) {
    return (
      <Image
        source={{ uri }}
        resizeMode="contain"
        className="w-full h-full"
        onError={() => setImgError(true)}
      />
    );
  }
  return <Smartphone size={22} color="#8E9099" strokeWidth={1.6} />;
}

export default function OrderDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { auth, isAppLoading } = useAuth();

  const orderId = Number(params.id);
  const isValidOrderId = Number.isInteger(orderId) && orderId > 0;

  const [detail, setDetail] = useState<CustomerOrderDetail | null>(null);
  const [settledKey, setSettledKey] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [reviewedVariantKeys, setReviewedVariantKeys] = useState<Set<string>>(
    () => new Set()
  );

  const [feedbackBanner, setFeedbackBanner] = useState<{
    variant: "success" | "danger";
    message: string;
  } | null>(null);

  const [cancelOrderTarget, setCancelOrderTarget] =
    useState<CustomerOrderSummary | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{
    orderId: number;
    orderCode?: string | null;
    items?: CustomerOrderItem[];
    variantId?: number | null;
  } | null>(null);

  useEffect(() => {
    if (!feedbackBanner) return;
    const timer = setTimeout(() => setFeedbackBanner(null), 5000);
    return () => clearTimeout(timer);
  }, [feedbackBanner]);

  const currentKey =
    !isAppLoading && auth.isAuthenticated && isValidOrderId
      ? `${orderId}|${reloadTick}`
      : "";

  const isLoading =
    isAppLoading ||
    (auth.isAuthenticated &&
      isValidOrderId &&
      !isRefreshing &&
      settledKey !== currentKey);

  const displayError =
    !isAppLoading && !auth.isAuthenticated
      ? "Vui lòng đăng nhập để xem chi tiết đơn hàng."
      : !isAppLoading && !isValidOrderId
        ? "Mã đơn hàng không hợp lệ."
        : error;

  useEffect(() => {
    if (!currentKey) return;

    let cancelled = false;

    async function fetchDetail() {
      const res = await getCustomerOrderDetailApi(orderId);
      if (cancelled) return;

      if (!res.ok) {
        setDetail(null);
        setError(res.error);
        setSettledKey(currentKey);
        setIsRefreshing(false);
        return;
      }

      const orderDetail = res.data;
      setDetail(orderDetail);
      setError(null);

      // Check existing review status for each item when order is delivered (status = 4)
      if (orderDetail.status === 4 && orderDetail.items?.length) {
        const variantIds = Array.from(
          new Set(
            orderDetail.items
              .map((item) => item.variantId)
              .filter((vid): vid is number => vid !== null && vid !== undefined)
          )
        );

        const checks = await Promise.all(
          variantIds.map(async (vid) => {
            const existRes = await fetchExistingCustomerCommentApi(
              orderDetail.id,
              vid
            );
            return existRes.ok && existRes.data !== null
              ? `${orderDetail.id}-${vid}`
              : null;
          })
        );

        if (!cancelled) {
          const reviewed = new Set<string>();
          for (const key of checks) {
            if (key) reviewed.add(key);
          }
          setReviewedVariantKeys(reviewed);
        }
      } else {
        setReviewedVariantKeys(new Set());
      }

      setSettledKey(currentKey);
      setIsRefreshing(false);
    }

    void fetchDetail();

    return () => {
      cancelled = true;
    };
  }, [currentKey, orderId]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setReloadTick((t) => t + 1);
  }, []);

  const handleOpenCancel = () => {
    if (!detail || detail.status !== 0) return;
    setCancelOrderTarget({
      id: detail.id,
      thoiGian: detail.thoiGian,
      tongTien: detail.tongTien,
      makh: detail.customer?.id ?? null,
      codeCart: detail.codeCart,
      status: detail.status,
      payment: detail.payment,
      cartShipping: detail.shippingInfo?.shippingId ?? null,
      discountCode: detail.discountCode ? Number(detail.discountCode) : null,
      save: detail.note,
      feeTransport: detail.feeTransport,
      feeback: detail.feeback,
      updatedAt: detail.updatedAt,
      statusPayment: detail.statusPayment,
    });
  };

  const handleCancelSuccess = (updatedOrder: CustomerOrderSummary) => {
    setCancelOrderTarget(null);
    setFeedbackBanner({
      variant: "success",
      message: `Đã gửi yêu cầu hủy đơn hàng ${updatedOrder.codeCart || `#${updatedOrder.id}`} thành công.`,
    });
    setReloadTick((t) => t + 1);
  };

  const handleOpenReviewItem = (item: CustomerOrderItem) => {
    if (!detail || detail.status !== 4 || item.variantId === null) return;
    setReviewTarget({
      orderId: detail.id,
      orderCode: detail.codeCart,
      items: detail.items,
      variantId: item.variantId,
    });
  };

  const handleOpenQuickReview = () => {
    if (!detail || detail.status !== 4) return;
    const itemsWithVariant = (detail.items || []).filter(
      (it) => it.variantId !== null
    );
    if (itemsWithVariant.length === 0) return;

    const firstUnreviewed =
      itemsWithVariant.find(
        (it) => !reviewedVariantKeys.has(`${detail.id}-${it.variantId}`)
      ) || itemsWithVariant[0];

    setReviewTarget({
      orderId: detail.id,
      orderCode: detail.codeCart,
      items: detail.items,
      variantId: firstUnreviewed.variantId,
    });
  };

  const handleReviewSuccess = (result: {
    orderId: number;
    variantId: number;
    isEdit: boolean;
  }) => {
    setReviewedVariantKeys((prev) => {
      const next = new Set(prev);
      next.add(`${result.orderId}-${result.variantId}`);
      return next;
    });
    setReviewTarget(null);
    setFeedbackBanner({
      variant: "success",
      message: result.isEdit
        ? "Đã cập nhật đánh giá sản phẩm thành công."
        : "Cảm ơn bạn đã gửi đánh giá sản phẩm!",
    });
  };

  const statusMeta = detail
    ? getOrderStatusMeta(detail.status, detail.statusLabel)
    : null;
  const paymentMeta = detail
    ? getPaymentStatusMeta(detail.statusPayment)
    : null;
  const canCancel = detail?.status === 0;
  const isDelivered = detail?.status === 4;
  const hasReviewableItem = Boolean(
    isDelivered && detail?.items?.some((it) => it.variantId !== null)
  );

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
      {/* Header */}
      <View className="bg-brand px-4 py-3 flex-row items-center justify-between border-b border-brand-hover">
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          className="flex-row items-center gap-2.5 py-1 pr-3 flex-1 active:opacity-75"
        >
          <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.2} />
          <View className="flex-1 min-w-0">
            <View className="flex-row items-center gap-2">
              <Text className="text-base font-bold text-ink-inverse">
                Chi tiết đơn hàng
              </Text>
              {detail?.codeCart ? (
                <View className="rounded bg-white/15 px-2 py-0.5">
                  <Text className="font-mono text-xs font-semibold text-ink-inverse">
                    {detail.codeCart}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text className="text-[11px] text-white/65" numberOfLines={1}>
              Thông tin trạng thái, giao nhận, sản phẩm và thanh toán
            </Text>
          </View>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#1E1E24"
          />
        }
      >
        {feedbackBanner ? (
          <AuthAlert
            variant={feedbackBanner.variant === "success" ? "success" : "danger"}
          >
            {feedbackBanner.message}
          </AuthAlert>
        ) : null}

        {isLoading ? (
          <View className="gap-4">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-36 w-full rounded-2xl" />
          </View>
        ) : displayError ? (
          <ErrorState
            title="Không thể tải chi tiết đơn hàng"
            message={displayError}
            onRetry={() => {
              setReloadTick((t) => t + 1);
            }}
          />
        ) : detail ? (
          <>
            {/* Section 1: Status & Order Info */}
            <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
              <View className="flex-row items-center justify-between gap-2 border-b border-line pb-3">
                <View className="flex-row items-center gap-2 flex-1">
                  <FileText size={17} color="#5A5D68" strokeWidth={2} />
                  <Text className="text-sm font-bold text-ink">
                    1. Trạng thái &amp; thông tin đơn hàng
                  </Text>
                </View>
                {statusMeta ? (
                  <Badge variant={statusMeta.badgeVariant}>
                    {statusMeta.label}
                  </Badge>
                ) : null}
              </View>

              <View className="gap-3">
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-xs text-ink-3">Mã đơn hàng</Text>
                  <Text className="font-mono text-sm font-bold text-ink">
                    {detail.codeCart || `#${detail.id}`}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-xs text-ink-3">
                    Phương thức thanh toán
                  </Text>
                  <View className="flex-row items-center gap-1.5 flex-1 justify-end">
                    <CreditCard size={14} color="#5A5D68" strokeWidth={2} />
                    <Text
                      className="text-xs font-semibold text-ink text-right"
                      numberOfLines={2}
                    >
                      {getPaymentMethodLabel(detail.payment)}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-xs text-ink-3">
                    Trạng thái thanh toán
                  </Text>
                  {paymentMeta ? (
                    <Badge variant={paymentMeta.badgeVariant} size="sm">
                      {paymentMeta.label}
                    </Badge>
                  ) : null}
                </View>

                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-xs text-ink-3">Thời gian đặt hàng</Text>
                  <Text className="text-xs font-medium text-ink">
                    {formatOrderDateTime(detail.thoiGian)}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-xs text-ink-3">Cập nhật gần nhất</Text>
                  <Text className="text-xs font-medium text-ink">
                    {formatOrderDateTime(detail.updatedAt)}
                  </Text>
                </View>
              </View>

              {detail.note &&
              detail.note.trim() &&
              detail.note.trim().toLowerCase() !== "active" ? (
                <View className="rounded-xl border border-line bg-canvas px-3.5 py-2.5">
                  <Text className="text-xs text-ink-2 leading-5">
                    <Text className="font-semibold text-ink">
                      Ghi chú đơn hàng:{" "}
                    </Text>
                    {detail.note.trim()}
                  </Text>
                </View>
              ) : null}

              {detail.feeback && detail.feeback.trim() ? (
                <View className="rounded-xl border border-danger/30 bg-danger-soft/60 px-3.5 py-3 flex-row items-start gap-2.5">
                  <View className="mt-0.5">
                    <MessageSquareWarning
                      size={16}
                      color="#B91C1C"
                      strokeWidth={2}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs font-bold text-danger">
                      Lý do hủy / Phản hồi đơn hàng
                    </Text>
                    <Text className="mt-0.5 text-xs text-ink leading-5">
                      {detail.feeback.trim()}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>

            {/* Section 2: Recipient & Shipping Info */}
            <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
              <View className="flex-row items-center gap-2 border-b border-line pb-3">
                <MapPin size={17} color="#5A5D68" strokeWidth={2} />
                <Text className="text-sm font-bold text-ink">
                  2. Người nhận &amp; thông tin giao hàng
                </Text>
              </View>

              <View className="gap-3">
                <View className="rounded-xl border border-line bg-canvas/70 p-3.5 gap-1.5">
                  <Text className="text-[11px] font-bold uppercase tracking-wider text-ink-3">
                    Thông tin nhận hàng
                  </Text>
                  <Text className="text-sm font-bold text-ink">
                    {detail.shippingInfo?.recipientName ||
                      "Chưa có tên người nhận"}
                  </Text>
                  <View className="flex-row items-center gap-1.5">
                    <Phone size={13} color="#6B6E78" strokeWidth={2} />
                    <Text className="text-xs text-ink-2">
                      {detail.shippingInfo?.phone || "Chưa có số điện thoại"}
                    </Text>
                  </View>
                  <Text className="text-xs leading-5 text-ink-2">
                    {detail.shippingInfo?.fullAddress ||
                      "Chưa có địa chỉ giao hàng"}
                  </Text>
                </View>

                <View className="rounded-xl border border-line bg-canvas/70 p-3.5 gap-1.5">
                  <Text className="text-[11px] font-bold uppercase tracking-wider text-ink-3">
                    Tài khoản đặt hàng
                  </Text>
                  <View className="flex-row items-center gap-1.5">
                    <User size={14} color="#5A5D68" strokeWidth={2} />
                    <Text className="text-sm font-semibold text-ink">
                      {detail.customer?.fullName || "Khách hàng"}
                    </Text>
                  </View>
                  <Text className="text-xs text-ink-2">
                    {detail.customer?.email || "—"}
                  </Text>
                  {detail.customer?.phone ? (
                    <Text className="text-xs text-ink-2">
                      SĐT: {detail.customer.phone}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>

            {/* Section 3: Order Items */}
            <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
              <View className="flex-row items-center gap-2 border-b border-line pb-3">
                <Package size={17} color="#5A5D68" strokeWidth={2} />
                <Text className="text-sm font-bold text-ink">
                  3. Danh sách sản phẩm (
                  {detail.totalItems ?? detail.items?.length ?? 0} sản phẩm)
                </Text>
              </View>

              {!detail.items || detail.items.length === 0 ? (
                <Text className="py-4 text-center text-sm text-ink-2">
                  Không có thông tin sản phẩm trong đơn hàng này.
                </Text>
              ) : (
                <View className="gap-3.5">
                  {detail.items.map((item, idx) => {
                    const variantText = formatVariantLabel(item);
                    const canReviewItem =
                      isDelivered && item.variantId !== null;
                    const hasReviewed =
                      item.variantId !== null &&
                      reviewedVariantKeys.has(`${detail.id}-${item.variantId}`);

                    return (
                      <View
                        key={`${item.variantId ?? "item"}-${idx}`}
                        className={
                          idx > 0
                            ? "border-t border-line pt-3.5 gap-2.5"
                            : "gap-2.5"
                        }
                      >
                        <View className="flex-row items-start gap-3">
                          <View className="w-16 h-16 rounded-xl border border-line bg-canvas p-1 items-center justify-center overflow-hidden shrink-0">
                            <OrderItemThumb thumbnail={item.thumbnail} />
                          </View>

                          <View className="flex-1 min-w-0 gap-1">
                            {item.slug ? (
                              <Pressable
                                onPress={() =>
                                  router.push({
                                    pathname: "/(tabs)/products/[slug]",
                                    params: { slug: item.slug! },
                                  })
                                }
                              >
                                <Text
                                  numberOfLines={2}
                                  className="text-sm font-semibold text-ink underline"
                                >
                                  {item.productName || "Sản phẩm"}
                                </Text>
                              </Pressable>
                            ) : (
                              <Text
                                numberOfLines={2}
                                className="text-sm font-semibold text-ink"
                              >
                                {item.productName || "Sản phẩm"}
                              </Text>
                            )}

                            {variantText ? (
                              <Text className="text-xs text-ink-2">
                                Phân loại: {variantText}
                              </Text>
                            ) : null}

                            <View className="flex-row items-center justify-between gap-2 mt-0.5">
                              <Text className="text-xs text-ink-2">
                                Đơn giá:{" "}
                                <Text className="font-medium text-ink">
                                  {formatVND(Number(item.unitPrice ?? 0))}
                                </Text>{" "}
                                × {item.quantity}
                              </Text>
                              <Text className="text-sm font-bold text-ink">
                                {formatVND(Number(item.lineTotal ?? 0))}
                              </Text>
                            </View>
                          </View>
                        </View>

                        {canReviewItem ? (
                          <View className="flex-row items-center justify-between gap-2 pt-0.5">
                            {hasReviewed ? (
                              <View className="flex-row items-center gap-1 rounded-full bg-success-soft px-2.5 py-1">
                                <CheckCircle2 size={12} color="#15803D" />
                                <Text className="text-[11px] font-semibold text-success">
                                  Đã đánh giá
                                </Text>
                              </View>
                            ) : (
                              <View />
                            )}

                            <Pressable
                              onPress={() => handleOpenReviewItem(item)}
                              accessibilityRole="button"
                              className="min-h-[36px] flex-row items-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-3 py-1.5 active:opacity-80"
                            >
                              <Star
                                size={14}
                                color="#F59E0B"
                                fill="#F59E0B"
                                strokeWidth={2}
                              />
                              <Text className="text-xs font-semibold text-ink">
                                {hasReviewed
                                  ? "Sửa đánh giá"
                                  : "Đánh giá sản phẩm"}
                              </Text>
                            </Pressable>
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Section 4: Payment Summary */}
            <View className="rounded-2xl border border-line bg-surface p-4 gap-3">
              <View className="flex-row items-center gap-2 border-b border-line pb-3">
                <Receipt size={17} color="#5A5D68" strokeWidth={2} />
                <Text className="text-sm font-bold text-ink">
                  4. Tổng kết thanh toán
                </Text>
              </View>

              <View className="gap-2.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm text-ink-2">Tạm tính</Text>
                  <Text className="text-sm font-medium text-ink">
                    {formatVND(Number(detail.subtotal ?? 0))}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between">
                  <Text className="text-sm text-ink-2">Phí vận chuyển</Text>
                  <Text className="text-sm font-medium text-ink">
                    {Number(detail.feeTransport ?? 0) > 0
                      ? formatVND(Number(detail.feeTransport))
                      : "Miễn phí"}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between">
                  <Text className="text-sm text-ink-2">
                    Giảm giá
                    {detail.discountCode ? ` (Mã #${detail.discountCode})` : ""}
                  </Text>
                  <Text className="text-sm font-medium text-success">
                    -{formatVND(Number(detail.discountAmount ?? 0))}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between border-t border-line pt-3">
                  <Text className="text-base font-bold text-ink">
                    Tổng thanh toán
                  </Text>
                  <Text className="text-lg font-bold text-ink">
                    {formatVND(Number(detail.tongTien ?? 0))}
                  </Text>
                </View>
              </View>
            </View>
          </>
        ) : null}
      </ScrollView>

      {/* Bottom Action Bar for Cancel (status 0) or Review (status 4) */}
      {!isLoading && !displayError && detail && (canCancel || hasReviewableItem) ? (
        <View className="border-t border-line bg-surface px-4 py-3 flex-row gap-3">
          {canCancel ? (
            <Pressable
              onPress={handleOpenCancel}
              accessibilityRole="button"
              className="flex-1 min-h-[46px] flex-row items-center justify-center gap-2 rounded-xl border border-danger/30 bg-danger-soft active:opacity-80"
            >
              <Ban size={17} color="#B91C1C" strokeWidth={2} />
              <Text className="text-sm font-bold text-danger">
                Hủy đơn hàng
              </Text>
            </Pressable>
          ) : null}

          {hasReviewableItem ? (
            <Pressable
              onPress={handleOpenQuickReview}
              accessibilityRole="button"
              className="flex-1 min-h-[46px] flex-row items-center justify-center gap-2 rounded-xl bg-brand active:bg-brand-hover"
            >
              <Star
                size={17}
                color="#F59E0B"
                fill="#F59E0B"
                strokeWidth={2}
              />
              <Text className="text-sm font-bold text-ink-inverse">
                Đánh giá sản phẩm
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Modals */}
      <CancelOrderModal
        visible={cancelOrderTarget !== null}
        order={cancelOrderTarget}
        onClose={() => setCancelOrderTarget(null)}
        onSuccess={handleCancelSuccess}
      />

      <OrderReviewModal
        visible={reviewTarget !== null}
        orderId={reviewTarget?.orderId ?? null}
        orderCode={reviewTarget?.orderCode}
        initialItems={reviewTarget?.items}
        initialVariantId={reviewTarget?.variantId}
        onClose={() => setReviewTarget(null)}
        onSuccess={handleReviewSuccess}
      />
    </SafeAreaView>
  );
}

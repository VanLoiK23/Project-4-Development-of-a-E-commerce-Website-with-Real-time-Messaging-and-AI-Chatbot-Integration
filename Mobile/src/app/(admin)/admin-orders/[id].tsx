import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  CreditCard,
  FileDown,
  FileText,
  Mail,
  MapPin,
  MessageSquareWarning,
  Package,
  Phone,
  Receipt,
  RefreshCw,
  Smartphone,
  User,
  X,
} from "lucide-react-native";
import { AuthAlert } from "@/components/auth";
import { Badge } from "@/components/ui/Badge";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  AdminOrderConfirmModal,
  AdminOrderReasonModal,
  AdminOrderStatusBadge,
  type AdminOrderConfirmMode,
  type AdminOrderReasonModalMode,
} from "@/components/admin/orders";
import {
  approveAdminCancelRequestApi,
  archiveAdminOrderApi,
  cancelAdminOrderApi,
  exportAdminOrderWordApi,
  getAdminOrderDetailApi,
  rejectAdminCancelRequestApi,
  restoreAdminOrderApi,
  updateAdminOrderStatusApi,
} from "@/api/admin-orders";
import { useAuth } from "@/context/AuthContext";
import { isActiveAdminUser } from "@/lib/auth-redirect";
import { formatVND } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";
import {
  canArchiveOrder,
  canStaffCancelOrder,
  formatAdminOrderDateTime,
  getAdminOrderStatusVisual,
  getNextOrderStatus,
  getOrderPaymentReadinessError,
  safeNumber,
  toOrderSummary,
  type AdminOrderViewMode,
  type OrderDetailResponse,
  type PhieuXuatResponse,
} from "@/types/admin-order";
import {
  formatVariantLabel,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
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

export default function AdminOrderDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; mode?: string }>();
  const { auth, isAppLoading } = useAuth();

  const orderId = Number(params.id);
  const isValidOrderId = Number.isInteger(orderId) && orderId > 0;
  const viewMode: AdminOrderViewMode =
    params.mode === "archived" ? "archived" : "active";

  const isAdminUser =
    auth.isAuthenticated && isActiveAdminUser(auth.user);

  const [detail, setDetail] = useState<OrderDetailResponse | null>(null);
  const [settledKey, setSettledKey] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [isActionBusy, setIsActionBusy] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [feedbackBanner, setFeedbackBanner] = useState<{
    variant: "success" | "danger";
    title?: string;
    message: string;
  } | null>(null);

  const [reasonModal, setReasonModal] = useState<{
    visible: boolean;
    mode: AdminOrderReasonModalMode;
    order: PhieuXuatResponse | null;
  }>({
    visible: false,
    mode: "cancel",
    order: null,
  });
  const [isReasonSubmitting, setIsReasonSubmitting] = useState(false);
  const [reasonError, setReasonError] = useState<string | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    visible: boolean;
    mode: AdminOrderConfirmMode;
    order: PhieuXuatResponse | null;
  }>({
    visible: false,
    mode: "archive",
    order: null,
  });
  const [isConfirmSubmitting, setIsConfirmSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    if (!feedbackBanner) return;
    const timer = setTimeout(() => setFeedbackBanner(null), 5000);
    return () => clearTimeout(timer);
  }, [feedbackBanner]);

  const currentKey =
    !isAppLoading && isAdminUser && isValidOrderId
      ? `${orderId}|${reloadTick}`
      : "";

  const isLoading =
    isAppLoading ||
    (isAdminUser &&
      isValidOrderId &&
      !isRefreshing &&
      settledKey !== currentKey);

  const displayError =
    !isAppLoading && !isAdminUser
      ? "Tài khoản không có quyền Quản trị viên (ADMIN)."
      : !isAppLoading && !isValidOrderId
        ? "Mã đơn hàng không hợp lệ."
        : error;

  useEffect(() => {
    if (!currentKey) return;

    let cancelled = false;

    async function fetchDetail() {
      const res = await getAdminOrderDetailApi(orderId);
      if (cancelled) return;

      if (res.ok) {
        setDetail(res.data);
        setError(null);
      } else {
        setDetail(null);
        setError(res.error);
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
    if (!isAdminUser || !isValidOrderId) return;
    setIsRefreshing(true);
    setReloadTick((t) => t + 1);
  }, [isAdminUser, isValidOrderId]);

  const summary = detail ? toOrderSummary(detail) : null;
  const isArchivedRecord =
    detail?.note?.trim().toLowerCase() === "disable" ||
    viewMode === "archived";

  const nextStatus = detail ? getNextOrderStatus(detail.status) : null;
  const nextVisual =
    nextStatus !== null ? getAdminOrderStatusVisual(nextStatus) : null;
  const paymentIssue = summary ? getOrderPaymentReadinessError(summary) : null;
  const paymentMeta = detail
    ? getPaymentStatusMeta(detail.statusPayment)
    : null;

  const executeAdvanceStatus = async (
    target: PhieuXuatResponse,
    targetNextStatus: number
  ) => {
    if (isActionBusy) return;
    setIsActionBusy(true);
    const res = await updateAdminOrderStatusApi(target.id, targetNextStatus);
    setIsActionBusy(false);

    if (!res.ok) {
      setFeedbackBanner({
        variant: "danger",
        title: "Cập nhật trạng thái thất bại",
        message: res.error,
      });
      return;
    }

    const updatedVisual = getAdminOrderStatusVisual(res.data.status);
    setFeedbackBanner({
      variant: "success",
      title: "Đã cập nhật trạng thái đơn hàng",
      message: `Đơn ${res.data.codeCart || `#${res.data.id}`} đã chuyển sang "${updatedVisual.label}".`,
    });
    setReloadTick((t) => t + 1);
  };

  const handleAdvanceStatusPress = () => {
    if (!summary || nextStatus === null || !nextVisual || paymentIssue) return;

    const actionText = nextVisual.nextActionLabel || nextVisual.label;
    if (Platform.OS === "web") {
      void executeAdvanceStatus(summary, nextStatus);
      return;
    }

    Alert.alert(
      "Xác nhận cập nhật trạng thái",
      `Chuyển đơn ${summary.codeCart} sang "${nextVisual.label}" (${actionText})?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xác nhận",
          onPress: () => {
            void executeAdvanceStatus(summary, nextStatus);
          },
        },
      ]
    );
  };

  const handleExportWord = async () => {
    if (!summary || isExporting) return;
    setIsExporting(true);
    const res = await exportAdminOrderWordApi(summary.id, summary.codeCart);
    setIsExporting(false);

    if (!res.ok) {
      setFeedbackBanner({
        variant: "danger",
        title: "Xuất file Word thất bại",
        message: res.error,
      });
      return;
    }

    setFeedbackBanner({
      variant: "success",
      title: "Đã xuất phiếu Word",
      message: `Tệp ${res.data.fileName} đã được xử lý thành công.`,
    });
  };

  const handleSubmitReasonModal = async (reason: string) => {
    if (!reasonModal.order || isReasonSubmitting) return;
    const target = reasonModal.order;
    const modeUsed = reasonModal.mode;

    setIsReasonSubmitting(true);
    setReasonError(null);

    const res =
      modeUsed === "cancel"
        ? await cancelAdminOrderApi(target.id, reason)
        : await rejectAdminCancelRequestApi(target.id, reason);

    setIsReasonSubmitting(false);

    if (!res.ok) {
      setReasonError(res.error);
      return;
    }

    setReasonModal({ visible: false, mode: "cancel", order: null });
    setFeedbackBanner({
      variant: "success",
      title:
        modeUsed === "cancel"
          ? "Đã hủy đơn hàng"
          : "Đã từ chối yêu cầu hủy đơn",
      message:
        modeUsed === "cancel"
          ? `Đơn ${res.data.codeCart || `#${res.data.id}`} đã bị hủy bởi cửa hàng và hoàn tồn kho.`
          : `Đơn ${res.data.codeCart || `#${res.data.id}`} đã quay lại trạng thái "Chờ xác nhận".`,
    });
    setReloadTick((t) => t + 1);
  };

  const handleConfirmModalAction = async () => {
    if (!confirmModal.order || isConfirmSubmitting) return;
    const target = confirmModal.order;
    const mode = confirmModal.mode;

    setIsConfirmSubmitting(true);
    setConfirmError(null);

    const res =
      mode === "approve-cancel"
        ? await approveAdminCancelRequestApi(target.id)
        : mode === "archive"
          ? await archiveAdminOrderApi(target.id)
          : await restoreAdminOrderApi(target.id);

    setIsConfirmSubmitting(false);

    if (!res.ok) {
      setConfirmError(res.error);
      return;
    }

    setConfirmModal({ visible: false, mode: "archive", order: null });

    if (mode === "approve-cancel") {
      setFeedbackBanner({
        variant: "success",
        title: "Đã duyệt yêu cầu hủy đơn",
        message: `Đơn ${res.data.codeCart || `#${res.data.id}`} đã chuyển sang "Đã hủy đơn" và hoàn tồn kho.`,
      });
      setReloadTick((t) => t + 1);
      return;
    }

    router.back();
  };

  const itemsList = Array.isArray(detail?.items) ? detail.items : [];
  const shippingAddress =
    detail?.shippingInfo?.fullAddress ||
    [
      detail?.shippingInfo?.addressDetail,
      detail?.shippingInfo?.district,
      detail?.shippingInfo?.province,
    ]
      .filter(Boolean)
      .join(", ") ||
    "Chưa có địa chỉ giao hàng";

  return (
    <SafeAreaView edges={[ "bottom"]} className="flex-1 bg-canvas">
      <View className="bg-white px-4 py-3 border-b border-gray-200 gap-2">
        <View className="flex-row items-center justify-between gap-2">
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Quay lại danh sách đơn hàng"
            className="flex-row items-center gap-2.5 flex-1 min-w-0 py-0.5 active:opacity-75"
          >
            <ArrowLeft size={20} color="#111827" strokeWidth={2.2} />

            <View className="flex-1 min-w-0">
              <Text className="text-base font-bold text-gray-900">
                Chi tiết đơn hàng
              </Text>
              <Text className="text-[11px] text-gray-500" numberOfLines={1}>
                Thông tin khách hàng, giao nhận, sản phẩm và xử lý đơn
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={handleRefresh}
            disabled={isLoading || isRefreshing}
            accessibilityRole="button"
            accessibilityLabel="Làm mới chi tiết đơn hàng"
            className="w-9 h-9 rounded-lg bg-gray-100 items-center justify-center active:opacity-75"
          >
            <RefreshCw size={16} color="#374151" strokeWidth={2} />
          </Pressable>
        </View>

        {detail ? (
          <View className="flex-row flex-wrap items-center gap-2 pl-7">
            <View className="rounded-md bg-gray-100 px-2 py-0.5">
              <Text className="font-mono text-xs font-semibold text-gray-800">
                {`${detail.codeCart || `ORD-${detail.id}`} • #${detail.id}`}
              </Text>
            </View>

            <AdminOrderStatusBadge
              status={detail.status}
              customLabel={detail.statusLabel}
              size="sm"
            />

            {isArchivedRecord ? (
              <View className="flex-row items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5">
                <Archive size={11} color="#6B7280" strokeWidth={2} />
                <Text className="text-[11px] font-semibold text-gray-700">
                  Đã lưu trữ
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }}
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
            variant={feedbackBanner.variant}
            title={feedbackBanner.title}
          >
            {feedbackBanner.message}
          </AuthAlert>
        ) : null}

        {isLoading ? (
          <View className="gap-4">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-36 w-full rounded-2xl" />
          </View>
        ) : displayError ? (
          <ErrorState
            title="Không thể tải chi tiết đơn hàng"
            message={displayError}
            onRetry={() => setReloadTick((t) => t + 1)}
          />
        ) : detail ? (
          <>
            {/* Section 1: Thông tin đơn hàng & thanh toán */}
            <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
              <View className="flex-row items-center justify-between gap-2 border-b border-line pb-3">
                <View className="flex-row items-center gap-2 flex-1">
                  <FileText size={17} color="#5A5D68" strokeWidth={2} />
                  <Text className="text-sm font-bold text-ink flex-1">
                    1. Thông tin đơn hàng &amp; thanh toán
                  </Text>
                </View>
                {paymentMeta ? (
                  <Badge variant={paymentMeta.badgeVariant} size="sm">
                    {paymentMeta.label}
                  </Badge>
                ) : null}
              </View>

              <View className="gap-3">
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-xs text-ink-3">
                    Mã phiếu xuất / Đơn
                  </Text>
                  <Text className="font-mono text-sm font-bold text-ink">
                    {detail.codeCart || `#${detail.id}`}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-xs text-ink-3">Phương thức TT</Text>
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
                  <Text className="text-xs text-ink-3">Ngày tạo đơn</Text>
                  <Text className="text-xs font-medium text-ink">
                    {formatAdminOrderDateTime(detail.thoiGian)}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-xs text-ink-3">Cập nhật gần nhất</Text>
                  <Text className="text-xs font-medium text-ink">
                    {formatAdminOrderDateTime(detail.updatedAt)}
                  </Text>
                </View>
              </View>

              {detail.note &&
                detail.note.trim() &&
                !["active", "disable"].includes(
                  detail.note.trim().toLowerCase()
                ) ? (
                <View className="rounded-xl border border-line bg-canvas px-3.5 py-2.5">
                  <Text className="text-xs text-ink-2 leading-5">
                    <Text className="font-semibold text-ink">
                      {"Ghi chú: "}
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

              {paymentIssue && !isArchivedRecord ? (
                <AuthAlert
                  variant="warn"
                  title="Chưa thể duyệt đơn sang chuẩn bị hàng"
                >
                  {paymentIssue}
                </AuthAlert>
              ) : null}
            </View>

            {/* Section 2: Khách hàng & thông tin người nhận */}
            <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
              <View className="flex-row items-center gap-2 border-b border-line pb-3">
                <MapPin size={17} color="#5A5D68" strokeWidth={2} />
                <Text className="text-sm font-bold text-ink">
                  2. Khách hàng &amp; thông tin người nhận
                </Text>
              </View>

              <View className="gap-3">
                {/* Recipient Info Card */}
                <View className="rounded-xl border border-line bg-canvas/70 p-3.5 gap-1.5">
                  <Text className="text-[11px] font-bold uppercase tracking-wider text-ink-3">
                    Thông tin người nhận hàng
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
                    {shippingAddress}
                  </Text>
                </View>

                {/* Customer Account Card */}
                <View className="rounded-xl border border-line bg-canvas/70 p-3.5 gap-1.5">
                  <Text className="text-[11px] font-bold uppercase tracking-wider text-ink-3">
                    Tài khoản khách hàng
                  </Text>
                  <View className="flex-row items-center gap-1.5">
                    <User size={14} color="#5A5D68" strokeWidth={2} />
                    <Text className="text-sm font-semibold text-ink flex-1">
                      {detail.customer?.fullName || "Khách hàng"}
                      {detail.customer?.id !== undefined &&
                        detail.customer?.id !== null ? (
                        <Text className="font-mono text-xs font-normal text-ink-2">
                          {` (#${detail.customer.id})`}
                        </Text>
                      ) : null}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <Mail size={13} color="#6B6E78" strokeWidth={2} />
                    <Text className="text-xs text-ink-2 flex-1">
                      {detail.customer?.email || "—"}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <Phone size={13} color="#6B6E78" strokeWidth={2} />
                    <Text className="text-xs text-ink-2">
                      {detail.customer?.phone || "—"}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Section 3: Danh sách sản phẩm */}
            <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
              <View className="flex-row items-center gap-2 border-b border-line pb-3">
                <Package size={17} color="#5A5D68" strokeWidth={2} />
                <Text className="text-sm font-bold text-ink">
                  {`3. Danh sách sản phẩm (${detail.totalItems ?? itemsList.length
                    } sản phẩm)`}
                </Text>
              </View>

              {itemsList.length === 0 ? (
                <Text className="py-4 text-center text-sm text-ink-2">
                  Không có thông tin sản phẩm trong đơn hàng này.
                </Text>
              ) : (
                <View className="gap-3.5">
                  {itemsList.map((item, idx) => {
                    const variantText = formatVariantLabel(item);
                    const unitPrice = safeNumber(item.unitPrice, 0);
                    const lineTotal = safeNumber(item.lineTotal, 0);
                    const qty = safeNumber(item.quantity, 0);

                    return (
                      <View
                        key={`${item.variantId ?? "item"}-${idx}`}
                        className={cn(
                          "flex-row items-start gap-3",
                          idx > 0 && "border-t border-line pt-3.5"
                        )}
                      >
                        <View className="w-16 h-16 rounded-xl border border-line bg-canvas p-1 items-center justify-center overflow-hidden shrink-0">
                          <OrderItemThumb thumbnail={item.thumbnail} />
                        </View>

                        <View className="flex-1 min-w-0 gap-1">
                          <Text
                            numberOfLines={2}
                            className="text-sm font-semibold text-ink"
                          >
                            {item.productName || "Sản phẩm"}
                          </Text>

                          <Text className="text-xs text-ink-2">
                            {variantText || "Phiên bản tiêu chuẩn"}
                            {item.variantId ? ` • PB #${item.variantId}` : ""}
                          </Text>

                          <View className="flex-row items-center justify-between gap-2 mt-0.5">
                            <Text className="text-xs text-ink-2">
                              {"Đơn giá: "}
                              <Text className="font-mono font-medium text-ink">
                                {formatVND(unitPrice)}
                              </Text>
                              {` × ${qty}`}
                            </Text>
                            <Text className="font-mono text-sm font-bold text-ink">
                              {formatVND(lineTotal)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Section 4: Tổng kết thanh toán */}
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
                  <Text className="font-mono text-sm font-medium text-ink">
                    {formatVND(safeNumber(detail.subtotal, 0))}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between">
                  <Text className="text-sm text-ink-2">Phí vận chuyển</Text>
                  <Text className="font-mono text-sm font-medium text-ink">
                    {safeNumber(detail.feeTransport, 0) > 0
                      ? formatVND(safeNumber(detail.feeTransport, 0))
                      : "Miễn phí"}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between">
                  <Text className="text-sm text-ink-2">
                    {"Giảm giá"}
                    {detail.discountCode ? ` (Mã #${detail.discountCode})` : ""}
                  </Text>
                  <Text className="font-mono text-sm font-medium text-success">
                    {`-${formatVND(safeNumber(detail.discountAmount, 0))}`}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between border-t border-line pt-3">
                  <Text className="text-base font-bold text-ink">
                    Tổng thanh toán
                  </Text>
                  <Text className="font-mono text-lg font-bold text-ink">
                    {formatVND(safeNumber(detail.tongTien, 0))}
                  </Text>
                </View>
              </View>
            </View>
          </>
        ) : null}
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      {!isLoading ? (
        <View className="border-t border-line bg-surface px-4 py-3 gap-2">
          {summary && !isArchivedRecord && nextStatus !== null && nextVisual ? (
            <Pressable
              onPress={handleAdvanceStatusPress}
              disabled={isActionBusy || Boolean(paymentIssue)}
              accessibilityRole="button"
              className={cn(
                "min-h-[44px] w-full flex-row items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5",
                isActionBusy || paymentIssue
                  ? "opacity-50"
                  : "active:bg-brand-hover"
              )}
            >
              {isActionBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.2} />
              )}
              <Text className="text-sm font-bold text-ink-inverse">
                {nextVisual.nextActionLabel || nextVisual.label}
              </Text>
            </Pressable>
          ) : null}

          {summary && !isArchivedRecord && summary.status === -2 ? (
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() =>
                  setConfirmModal({
                    visible: true,
                    mode: "approve-cancel",
                    order: summary,
                  })
                }
                disabled={isActionBusy}
                accessibilityRole="button"
                className={cn(
                  "flex-1 min-h-[42px] flex-row items-center justify-center gap-1.5 rounded-xl bg-danger px-3 py-2",
                  isActionBusy ? "opacity-55" : "active:opacity-85"
                )}
              >
                <Check size={15} color="#FFFFFF" strokeWidth={2.2} />
                <Text className="text-xs font-bold text-ink-inverse">
                  Duyệt yêu cầu hủy
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setReasonError(null);
                  setReasonModal({
                    visible: true,
                    mode: "reject-cancel",
                    order: summary,
                  });
                }}
                disabled={isActionBusy}
                accessibilityRole="button"
                className={cn(
                  "flex-1 min-h-[42px] flex-row items-center justify-center gap-1.5 rounded-xl border border-warn/35 bg-warn-soft px-3 py-2",
                  isActionBusy ? "opacity-55" : "active:opacity-80"
                )}
              >
                <X size={15} color="#B45309" strokeWidth={2.2} />
                <Text className="text-xs font-bold text-warn">Từ chối hủy</Text>
              </Pressable>
            </View>
          ) : null}

          <View className="flex-row flex-wrap items-center gap-2">
            {/* {summary ? (
              <Pressable
                onPress={() => void handleExportWord()}
                disabled={isExporting}
                accessibilityRole="button"
                className={cn(
                  "min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-xl border border-tech/35 bg-tech-soft px-3.5 py-2",
                  isExporting ? "opacity-55" : "active:opacity-80"
                )}
              >
                {isExporting ? (
                  <ActivityIndicator size="small" color="#0284C7" />
                ) : (
                  <FileDown size={15} color="#0284C7" strokeWidth={2} />
                )}
                <Text className="text-xs font-bold text-tech">
                  {isExporting ? "Đang xuất..." : "Xuất Word"}
                </Text>
              </Pressable>
            ) : null} */}

            {summary &&
              !isArchivedRecord &&
              canStaffCancelOrder(summary.status) ? (
              <Pressable
                onPress={() => {
                  setReasonError(null);
                  setReasonModal({
                    visible: true,
                    mode: "cancel",
                    order: summary,
                  });
                }}
                disabled={isActionBusy}
                accessibilityRole="button"
                className={cn(
                  "min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-xl border border-danger/35 bg-danger-soft px-3.5 py-2",
                  isActionBusy ? "opacity-55" : "active:opacity-80"
                )}
              >
                <Ban size={15} color="#B91C1C" strokeWidth={2} />
                <Text className="text-xs font-bold text-danger">Hủy đơn</Text>
              </Pressable>
            ) : null}

            {summary &&
              !isArchivedRecord &&
              canArchiveOrder(summary.status) ? (
              <Pressable
                onPress={() => {
                  setConfirmError(null);
                  setConfirmModal({
                    visible: true,
                    mode: "archive",
                    order: summary,
                  });
                }}
                disabled={isActionBusy}
                accessibilityRole="button"
                className={cn(
                  "min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-xl border border-line bg-canvas px-3.5 py-2",
                  isActionBusy ? "opacity-55" : "active:opacity-80"
                )}
              >
                <Archive size={15} color="#5A5D68" strokeWidth={2} />
                <Text className="text-xs font-semibold text-ink-2">Lưu trữ</Text>
              </Pressable>
            ) : null}

            {summary && isArchivedRecord ? (
              <Pressable
                onPress={() => {
                  setConfirmError(null);
                  setConfirmModal({
                    visible: true,
                    mode: "restore",
                    order: summary,
                  });
                }}
                disabled={isActionBusy}
                accessibilityRole="button"
                className={cn(
                  "flex-1 min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-xl bg-brand px-3.5 py-2",
                  isActionBusy ? "opacity-55" : "active:bg-brand-hover"
                )}
              >
                <ArchiveRestore size={15} color="#FFFFFF" strokeWidth={2} />
                <Text className="text-xs font-bold text-ink-inverse">
                  Khôi phục đơn hàng
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              className="ml-auto min-h-[40px] flex-row items-center justify-center rounded-xl border border-line bg-surface-subtle px-4 py-2 active:opacity-80"
            >
              <Text className="text-xs font-semibold text-ink">Đóng</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <AdminOrderReasonModal
        visible={reasonModal.visible}
        mode={reasonModal.mode}
        order={reasonModal.order}
        isSubmitting={isReasonSubmitting}
        errorMessage={reasonError}
        onClose={() => {
          if (!isReasonSubmitting) {
            setReasonModal({ visible: false, mode: "cancel", order: null });
            setReasonError(null);
          }
        }}
        onConfirm={(reason) => {
          void handleSubmitReasonModal(reason);
        }}
      />

      {/* Confirm Modal (Approve Cancel / Archive / Restore) */}
      <AdminOrderConfirmModal
        visible={confirmModal.visible}
        mode={confirmModal.mode}
        order={confirmModal.order}
        isSubmitting={isConfirmSubmitting}
        errorMessage={confirmError}
        onClose={() => {
          if (!isConfirmSubmitting) {
            setConfirmModal({ visible: false, mode: "archive", order: null });
            setConfirmError(null);
          }
        }}
        onConfirm={() => {
          void handleConfirmModalAction();
        }}
      />
    </SafeAreaView>
  );
}

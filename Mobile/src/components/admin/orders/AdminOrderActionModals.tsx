import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowRight,
  Ban,
  CheckCircle2,
  ShieldAlert,
  X,
} from "lucide-react-native";
import { AuthAlert } from "@/components/auth";
import {
  AdminOrderStatusBadge,
  AdminPaymentBadge,
} from "@/components/admin/orders/AdminOrderStatusBadge";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  ADMIN_CANCEL_REASON_SUGGESTIONS,
  ADMIN_REJECT_CANCEL_SUGGESTIONS,
  canStaffCancelOrder,
  getAdminOrderStatusVisual,
  getNextOrderStatus,
  getOrderPaymentReadinessError,
  safeNumber,
  type PhieuXuatResponse,
} from "@/types/admin-order";

export interface AdminOrderQuickUpdateModalProps {
  visible: boolean;
  order: PhieuXuatResponse | null;
  isSubmitting: boolean;
  onClose: () => void;
  onAdvanceStatus: (order: PhieuXuatResponse, nextStatus: number) => void;
  onRequestCancel: (order: PhieuXuatResponse) => void;
}

export function AdminOrderQuickUpdateModal({
  visible,
  order,
  isSubmitting,
  onClose,
  onAdvanceStatus,
  onRequestCancel,
}: AdminOrderQuickUpdateModalProps) {
  if (!visible || !order) return null;

  const nextStatus = getNextOrderStatus(order.status);
  const nextVisual =
    nextStatus !== null ? getAdminOrderStatusVisual(nextStatus) : null;
  const paymentIssue = getOrderPaymentReadinessError(order);
  const canCancel = canStaffCancelOrder(order.status);
  const displayCode = order.codeCart?.trim() || `ORD-${order.id}`;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <View className="flex-1 justify-end bg-black/45">
        <Pressable
          className="flex-1"
          onPress={() => {
            if (!isSubmitting) onClose();
          }}
        />

        <View className="rounded-t-3xl border-t border-line bg-surface px-5 pt-4 pb-8 gap-4">
          <View className="self-center w-10 h-1 rounded-full bg-line" />

          <View className="flex-row items-start justify-between gap-3 border-b border-line pb-3.5">
            <View className="flex-1 gap-1">
              <Text className="text-base font-bold text-ink">
                Cập nhật trạng thái đơn hàng
              </Text>
              <View className="flex-row flex-wrap items-center gap-2">
                <Text className="font-mono text-xs font-semibold text-ink-2">
                  {`${displayCode} • #${order.id}`}
                </Text>
                <AdminOrderStatusBadge status={order.status} size="sm" />
              </View>
            </View>

            <Pressable
              onPress={onClose}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityLabel="Đóng"
              className="w-8 h-8 rounded-full border border-line bg-surface-subtle items-center justify-center active:opacity-75"
            >
              <X size={16} color="#5A5D68" strokeWidth={2} />
            </Pressable>
          </View>

          <View className="gap-2.5">
            {nextStatus !== null && nextVisual ? (
              <Pressable
                disabled={isSubmitting || Boolean(paymentIssue)}
                onPress={() => {
                  onAdvanceStatus(order, nextStatus);
                }}
                accessibilityRole="button"
                className={cn(
                  "rounded-2xl border p-4 gap-2",
                  paymentIssue
                    ? "border-line bg-canvas opacity-70"
                    : "border-brand/25 bg-canvas active:bg-surface-subtle"
                )}
              >
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-2 flex-1">
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#0369A1" />
                    ) : (
                      <ArrowRight size={17} color="#0369A1" strokeWidth={2.2} />
                    )}
                    <Text className="text-sm font-bold text-ink flex-1">
                      {nextVisual.nextActionLabel || nextVisual.label}
                    </Text>
                  </View>
                  <AdminOrderStatusBadge status={nextStatus} size="sm" />
                </View>

                {paymentIssue ? (
                  <Text className="text-xs leading-4 text-danger">
                    {paymentIssue}
                  </Text>
                ) : (
                  <Text className="text-xs text-ink-2">
                    {`Chuyển đơn ${displayCode} sang trạng thái "${nextVisual.label}"`}
                  </Text>
                )}
              </Pressable>
            ) : null}

            {canCancel ? (
              <Pressable
                disabled={isSubmitting}
                onPress={() => {
                  onClose();
                  onRequestCancel(order);
                }}
                accessibilityRole="button"
                className="flex-row items-center gap-3 rounded-2xl border border-danger/30 bg-danger-soft/60 p-4 active:opacity-80"
              >
                <Ban size={18} color="#B91C1C" strokeWidth={2} />
                <View className="flex-1">
                  <Text className="text-sm font-bold text-danger">
                    Hủy đơn hàng (Cửa hàng hủy)
                  </Text>
                  <Text className="text-xs text-ink-2 mt-0.5">
                    Hoàn lại tồn kho và ghi nhận lý do hủy đơn
                  </Text>
                </View>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

export type AdminOrderReasonModalMode = "cancel" | "reject-cancel";

export interface AdminOrderReasonModalProps {
  visible: boolean;
  mode: AdminOrderReasonModalMode;
  order: PhieuXuatResponse | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export function AdminOrderReasonModal({
  visible,
  mode,
  order,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: AdminOrderReasonModalProps) {
  if (!visible || !order) return null;

  return (
    <AdminOrderReasonModalContent
      key={`${mode}-${order.id}`}
      mode={mode}
      order={order}
      isSubmitting={isSubmitting}
      errorMessage={errorMessage}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

function AdminOrderReasonModalContent({
  mode,
  order,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: Omit<AdminOrderReasonModalProps, "visible"> & {
  order: PhieuXuatResponse;
}) {
  const [reason, setReason] = useState("");
  const isCancelMode = mode === "cancel";
  const suggestions = isCancelMode
    ? ADMIN_CANCEL_REASON_SUGGESTIONS
    : ADMIN_REJECT_CANCEL_SUGGESTIONS;
  const displayCode = order.codeCart?.trim() || `ORD-${order.id}`;

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <KeyboardAvoidingView
        className="flex-1 justify-end bg-black/50"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable
          className="flex-1"
          onPress={() => {
            if (!isSubmitting) onClose();
          }}
        />

        <View className="max-h-[88%] rounded-t-3xl border-t border-line bg-surface overflow-hidden">
          {/* Header */}
          <View className="flex-row items-start justify-between gap-3 border-b border-line px-5 py-4">
            <View className="flex-row items-center gap-3 flex-1">
              <View
                className={cn(
                  "w-10 h-10 rounded-xl items-center justify-center shrink-0",
                  isCancelMode ? "bg-danger-soft" : "bg-warn-soft"
                )}
              >
                {isCancelMode ? (
                  <Ban size={20} color="#B91C1C" strokeWidth={2} />
                ) : (
                  <ShieldAlert size={20} color="#B45309" strokeWidth={2} />
                )}
              </View>
              <View className="flex-1">
                <Text className="text-base font-bold text-ink">
                  {isCancelMode
                    ? "Hủy đơn hàng phía cửa hàng"
                    : "Từ chối yêu cầu hủy đơn"}
                </Text>
                <Text className="text-xs text-ink-2 mt-0.5">
                  {"Mã đơn: "}
                  <Text className="font-mono font-semibold text-ink">
                    {`${displayCode} • #${order.id}`}
                  </Text>
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityLabel="Đóng hộp thoại"
              className="w-8 h-8 rounded-full border border-line bg-surface-subtle items-center justify-center active:opacity-75"
            >
              <X size={16} color="#5A5D68" strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, gap: 16 }}
          >
            <View
              className={cn(
                "rounded-xl border px-3.5 py-2.5 gap-1",
                isCancelMode
                  ? "border-danger/25 bg-danger-soft/55"
                  : "border-warn/30 bg-warn-soft/55"
              )}
            >
              <Text
                className={cn(
                  "text-xs font-bold",
                  isCancelMode ? "text-danger" : "text-warn"
                )}
              >
                {isCancelMode
                  ? 'Đơn sẽ chuyển sang trạng thái "Đã hủy bởi cửa hàng"'
                  : 'Đơn sẽ quay lại trạng thái "Chờ xác nhận"'}
              </Text>
              <Text className="text-xs text-ink-2 leading-5">
                {isCancelMode
                  ? 'Hệ thống sẽ tự động hoàn trả lại tồn kho cho các phiên bản sản phẩm trong đơn. Lý do có thể để trống (mặc định: "Cửa hàng hủy đơn").'
                  : "Lý do từ chối sẽ được ghi nhận vào phản hồi đơn hàng để khách theo dõi."}
              </Text>
            </View>

            {!isCancelMode && order.feeback && order.feeback.trim() ? (
              <View className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 gap-1">
                <Text className="text-xs font-semibold text-ink-2">
                  Lý do khách hàng yêu cầu hủy:
                </Text>
                <Text className="text-xs text-ink leading-5">
                  {order.feeback.trim()}
                </Text>
              </View>
            ) : null}

            {errorMessage ? (
              <AuthAlert
                variant="danger"
                title={
                  isCancelMode
                    ? "Không thể hủy đơn hàng"
                    : "Không thể từ chối yêu cầu hủy"
                }
              >
                {errorMessage}
              </AuthAlert>
            ) : null}

            <View className="gap-2">
              <Text className="text-xs font-bold uppercase tracking-wider text-ink-2">
                Chọn nhanh lý do
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {suggestions.map((suggestion) => {
                  const selected = reason.trim() === suggestion;
                  return (
                    <Pressable
                      key={suggestion}
                      disabled={isSubmitting}
                      onPress={() => setReason(suggestion)}
                      className={cn(
                        "rounded-xl border px-3 py-2 active:opacity-80",
                        selected
                          ? "border-brand bg-brand"
                          : "border-line bg-canvas"
                      )}
                    >
                      <Text
                        className={cn(
                          "text-xs font-medium",
                          selected ? "text-ink-inverse" : "text-ink-2"
                        )}
                      >
                        {suggestion}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View className="gap-1.5">
              <Text className="text-sm font-semibold text-ink">
                {isCancelMode
                  ? "Lý do hủy đơn (tùy chọn)"
                  : "Lý do từ chối yêu cầu hủy (tùy chọn)"}
              </Text>
              <TextInput
                multiline
                numberOfLines={3}
                value={reason}
                onChangeText={setReason}
                editable={!isSubmitting}
                maxLength={255}
                textAlignVertical="top"
                placeholder={
                  isCancelMode
                    ? "Nhập lý do hủy đơn (tối đa 255 ký tự)..."
                    : "Nhập lý do từ chối để thông báo tới khách hàng..."
                }
                placeholderTextColor="#8E9099"
                className="min-h-[90px] rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink"
              />
              <Text className="text-right text-[11px] text-ink-3">
                {`${reason.length}/255 ký tự`}
              </Text>
            </View>

            <View className="flex-row gap-3 border-t border-line pt-4">
              <Pressable
                onPress={onClose}
                disabled={isSubmitting}
                accessibilityRole="button"
                className="flex-1 min-h-[44px] rounded-xl border border-line bg-surface-subtle items-center justify-center active:opacity-80"
              >
                <Text className="text-sm font-semibold text-ink">Đóng</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  if (!isSubmitting) onConfirm(reason.trim());
                }}
                disabled={isSubmitting}
                accessibilityRole="button"
                className={cn(
                  "flex-1 min-h-[44px] rounded-xl items-center justify-center flex-row gap-2",
                  isCancelMode ? "bg-danger" : "bg-brand",
                  isSubmitting ? "opacity-60" : "active:opacity-85"
                )}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : null}
                <Text className="text-sm font-bold text-ink-inverse">
                  {isCancelMode ? "Xác nhận hủy" : "Xác nhận từ chối"}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export type AdminOrderConfirmMode = "approve-cancel" | "archive" | "restore";

export interface AdminOrderConfirmModalProps {
  visible: boolean;
  mode: AdminOrderConfirmMode;
  order: PhieuXuatResponse | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export function AdminOrderConfirmModal({
  visible,
  mode,
  order,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: AdminOrderConfirmModalProps) {
  if (!visible || !order) return null;

  const displayCode = order.codeCart?.trim() || `ORD-${order.id}`;

  const config = {
    "approve-cancel": {
      title: "Xác nhận duyệt yêu cầu hủy đơn",
      description:
        'Đơn hàng sẽ chuyển sang trạng thái "Đã hủy đơn" và hệ thống sẽ hoàn trả lại số lượng tồn kho cho các sản phẩm trong đơn.',
      Icon: AlertTriangle,
      iconBg: "bg-danger-soft",
      iconColor: "#B91C1C",
      confirmLabel: "Duyệt hủy đơn",
      confirmBg: "bg-danger",
      noticeClass: "border-danger/25 bg-danger-soft/55",
      noticeTitleClass: "text-danger",
      noticeTitle:
        "Thao tác duyệt hủy không thể hoàn tác trạng thái xử lý trước đó.",
    },
    archive: {
      title: "Xác nhận lưu trữ đơn hàng",
      description:
        "Đơn hàng sẽ được chuyển vào danh sách Đơn hàng đã lưu trữ để giữ danh sách chính gọn gàng. Bạn có thể khôi phục bất kỳ lúc nào.",
      Icon: Archive,
      iconBg: "bg-warn-soft",
      iconColor: "#B45309",
      confirmLabel: "Lưu trữ đơn",
      confirmBg: "bg-brand",
      noticeClass: "border-line bg-canvas",
      noticeTitleClass: "text-ink",
      noticeTitle: "Chỉ lưu trữ được đơn đã giao thành công hoặc đã hủy.",
    },
    restore: {
      title: "Khôi phục đơn hàng",
      description:
        "Đơn hàng sẽ được khôi phục và hiển thị trở lại trong danh sách đơn hàng hoạt động chính.",
      Icon: ArchiveRestore,
      iconBg: "bg-success-soft",
      iconColor: "#15803D",
      confirmLabel: "Khôi phục đơn",
      confirmBg: "bg-brand",
      noticeClass: "border-success/25 bg-success-soft/55",
      noticeTitleClass: "text-success",
      noticeTitle: "Đơn hàng sẽ giữ nguyên trạng thái lịch sử khi khôi phục.",
    },
  }[mode];

  const IconComp = config.Icon;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <View className="flex-1 justify-end bg-black/50">
        <Pressable
          className="flex-1"
          onPress={() => {
            if (!isSubmitting) onClose();
          }}
        />

        <View className="max-h-[86%] rounded-t-3xl border-t border-line bg-surface overflow-hidden">
          {/* Header */}
          <View className="flex-row items-start justify-between gap-3 border-b border-line px-5 py-4">
            <View className="flex-row items-center gap-3 flex-1">
              <View
                className={cn(
                  "w-10 h-10 rounded-xl items-center justify-center shrink-0",
                  config.iconBg
                )}
              >
                <IconComp size={20} color={config.iconColor} strokeWidth={2} />
              </View>
              <View className="flex-1">
                <Text className="text-base font-bold text-ink">
                  {config.title}
                </Text>
                <Text className="text-xs text-ink-2 mt-0.5">
                  {"Mã đơn: "}
                  <Text className="font-mono font-semibold text-ink">
                    {displayCode}
                  </Text>
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityLabel="Đóng hộp thoại xác nhận"
              className="w-8 h-8 rounded-full border border-line bg-surface-subtle items-center justify-center active:opacity-75"
            >
              <X size={16} color="#5A5D68" strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
            <View
              className={cn("rounded-xl border p-3.5 gap-1", config.noticeClass)}
            >
              <Text className={cn("text-xs font-bold", config.noticeTitleClass)}>
                {config.noticeTitle}
              </Text>
              <Text className="text-xs text-ink-2 leading-5">
                {config.description}
              </Text>
            </View>

            {errorMessage ? (
              <AuthAlert variant="danger" title="Thao tác thất bại">
                {errorMessage}
              </AuthAlert>
            ) : null}

            {/* Summary */}
            <View className="rounded-xl border border-line bg-canvas p-3.5 gap-2.5">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-xs text-ink-2">Mã đơn hàng</Text>
                <Text className="font-mono text-xs font-semibold text-ink">
                  {`${displayCode} (#${order.id})`}
                </Text>
              </View>

              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-xs text-ink-2">Tổng giá trị</Text>
                <Text className="font-mono text-xs font-bold text-ink">
                  {formatVND(safeNumber(order.tongTien, 0))}
                </Text>
              </View>

              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-xs text-ink-2">Trạng thái hiện tại</Text>
                <AdminOrderStatusBadge status={order.status} size="sm" />
              </View>

              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-xs text-ink-2">Thanh toán</Text>
                <AdminPaymentBadge
                  payment={order.payment}
                  statusPayment={order.statusPayment}
                  compact
                />
              </View>

              {mode === "approve-cancel" && order.feeback ? (
                <View className="border-t border-line pt-2 gap-0.5">
                  <Text className="text-xs font-semibold text-ink-2">
                    Lý do khách yêu cầu hủy:
                  </Text>
                  <Text className="text-xs text-ink leading-5">
                    {order.feeback}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Footer buttons */}
            <View className="flex-row gap-3 border-t border-line pt-4">
              <Pressable
                onPress={onClose}
                disabled={isSubmitting}
                accessibilityRole="button"
                className="flex-1 min-h-[44px] rounded-xl border border-line bg-surface-subtle items-center justify-center active:opacity-80"
              >
                <Text className="text-sm font-semibold text-ink">Hủy bỏ</Text>
              </Pressable>

              <Pressable
                onPress={onConfirm}
                disabled={isSubmitting}
                accessibilityRole="button"
                className={cn(
                  "flex-1 min-h-[44px] rounded-xl items-center justify-center flex-row gap-2",
                  config.confirmBg,
                  isSubmitting ? "opacity-60" : "active:opacity-85"
                )}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : mode === "restore" ? (
                  <CheckCircle2 size={16} color="#FFFFFF" strokeWidth={2} />
                ) : mode === "archive" ? (
                  <Archive size={16} color="#FFFFFF" strokeWidth={2} />
                ) : null}
                <Text className="text-sm font-bold text-ink-inverse">
                  {config.confirmLabel}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

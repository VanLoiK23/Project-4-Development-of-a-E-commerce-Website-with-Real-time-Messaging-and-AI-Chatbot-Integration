import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import {
  Archive,
  ArchiveRestore,
  Check,
  ChevronDown,
  Clock,
  CreditCard,
  Eye,
  MessageSquareWarning,
  Truck,
  X,
} from "lucide-react-native";
import {
  AdminOrderStatusBadge,
  AdminPaymentBadge,
} from "@/components/admin/orders/AdminOrderStatusBadge";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  canArchiveOrder,
  canStaffCancelOrder,
  formatAdminOrderDateTime,
  getAdminOrderStatusVisual,
  getNextOrderStatus,
  safeNumber,
  type AdminOrderViewMode,
  type PhieuXuatResponse,
} from "@/types/admin-order";

export interface AdminOrderCardProps {
  order: PhieuXuatResponse;
  viewMode: AdminOrderViewMode;
  isBusy?: boolean;
  onViewDetail: (orderId: number) => void;
  onOpenQuickUpdate: (order: PhieuXuatResponse) => void;
  onRequestApproveCancel: (order: PhieuXuatResponse) => void;
  onRequestRejectCancel: (order: PhieuXuatResponse) => void;
  onRequestArchive: (order: PhieuXuatResponse) => void;
  onRequestRestore: (order: PhieuXuatResponse) => void;
}

export function AdminOrderCard({
  order,
  viewMode,
  isBusy = false,
  onViewDetail,
  onOpenQuickUpdate,
  onRequestApproveCancel,
  onRequestRejectCancel,
  onRequestArchive,
  onRequestRestore,
}: AdminOrderCardProps) {
  const nextStatus = getNextOrderStatus(order.status);
  const nextVisual =
    nextStatus !== null ? getAdminOrderStatusVisual(nextStatus) : null;
  const isCancelRequested = order.status === -2;
  const canUpdateStatus =
    viewMode === "active" &&
    (nextStatus !== null || canStaffCancelOrder(order.status));
  const archivable = viewMode === "active" && canArchiveOrder(order.status);

  const totalAmount = safeNumber(order.tongTien, 0);
  const shippingFee = safeNumber(order.feeTransport, 0);
  const displayCode = order.codeCart?.trim() || `ORD-${order.id}`;

  return (
    <Pressable
      onPress={() => onViewDetail(order.id)}
      accessibilityRole="button"
      accessibilityLabel={`Đơn hàng ${displayCode}`}
      className="rounded-2xl border border-line bg-surface p-4 gap-3 active:bg-canvas/60"
    >
      <View className="flex-row items-start justify-between gap-2 border-b border-line pb-3">
        <View className="flex-1 min-w-0 gap-1">
          <Text
            className="font-mono text-sm font-bold text-ink"
            numberOfLines={1}
          >
            {displayCode}
          </Text>
          <Text className="font-mono text-xs text-ink-2">
            {`#${order.id}`}
            {order.makh !== null && order.makh !== undefined
              ? ` • KH #${order.makh}`
              : ""}
          </Text>
        </View>

        <AdminOrderStatusBadge status={order.status} size="sm" />
      </View>

      <View className="gap-2">
        <View className="flex-row items-start gap-2">
          <View className="mt-0.5">
            <Clock size={14} color="#6B6E78" strokeWidth={2} />
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-xs text-ink-2">
              {"Ngày đặt: "}
              <Text className="font-semibold text-ink">
                {formatAdminOrderDateTime(order.thoiGian)}
              </Text>
            </Text>
            {order.updatedAt ? (
              <Text className="text-[11px] text-ink-3">
                {`Cập nhật: ${formatAdminOrderDateTime(order.updatedAt)}`}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          <CreditCard size={14} color="#6B6E78" strokeWidth={2} />
          <View className="flex-1">
            <AdminPaymentBadge
              payment={order.payment}
              statusPayment={order.statusPayment}
              compact
            />
          </View>
        </View>

        <View className="flex-row items-center justify-between gap-2 pt-0.5">
          <View className="flex-row items-center gap-2">
            <Truck size={14} color="#6B6E78" strokeWidth={2} />
            <Text className="text-xs text-ink-2">
              {"Phí VC: "}
              <Text className="font-semibold text-ink">
                {shippingFee > 0 ? formatVND(shippingFee) : "Miễn phí"}
              </Text>
            </Text>
          </View>

          <Text className="font-mono text-base font-bold text-ink">
            {formatVND(totalAmount)}
          </Text>
        </View>
      </View>

      {order.feeback && order.feeback.trim() ? (
        <View className="flex-row items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft/50 px-3 py-2">
          <View className="mt-0.5">
            <MessageSquareWarning size={14} color="#B91C1C" strokeWidth={2} />
          </View>
          <Text className="flex-1 text-xs text-ink leading-4">
            <Text className="font-semibold text-danger">
              {"Lý do / Phản hồi: "}
            </Text>
            {order.feeback.trim()}
          </Text>
        </View>
      ) : null}

      {/* Actions Row */}
      <View className="flex-row flex-wrap items-center justify-end gap-2 border-t border-line pt-3">
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onViewDetail(order.id);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Xem chi tiết đơn hàng ${displayCode}`}
          className="min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-3 py-2 active:opacity-80"
        >
          <Eye size={14} color="#1E1E24" strokeWidth={2} />
          <Text className="text-xs font-semibold text-ink">Chi tiết</Text>
        </Pressable>

        {viewMode === "active" && isCancelRequested ? (
          <>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onRequestApproveCancel(order);
              }}
              disabled={isBusy}
              accessibilityRole="button"
              accessibilityLabel={`Duyệt hủy đơn ${displayCode}`}
              className={cn(
                "min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl border border-danger/35 bg-danger-soft px-3 py-2",
                isBusy ? "opacity-55" : "active:opacity-80"
              )}
            >
              {isBusy ? (
                <ActivityIndicator size="small" color="#B91C1C" />
              ) : (
                <Check size={14} color="#B91C1C" strokeWidth={2.2} />
              )}
              <Text className="text-xs font-bold text-danger">Duyệt hủy</Text>
            </Pressable>

            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onRequestRejectCancel(order);
              }}
              disabled={isBusy}
              accessibilityRole="button"
              accessibilityLabel={`Từ chối yêu cầu hủy đơn ${displayCode}`}
              className={cn(
                "min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl border border-warn/35 bg-warn-soft px-3 py-2",
                isBusy ? "opacity-55" : "active:opacity-80"
              )}
            >
              <X size={14} color="#B45309" strokeWidth={2.2} />
              <Text className="text-xs font-bold text-warn">Từ chối</Text>
            </Pressable>
          </>
        ) : null}

        {viewMode === "active" && !isCancelRequested && canUpdateStatus ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onOpenQuickUpdate(order);
            }}
            disabled={isBusy}
            accessibilityRole="button"
            accessibilityLabel={`Cập nhật trạng thái đơn ${displayCode}`}
            className={cn(
              "min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl bg-brand px-3.5 py-2",
              isBusy ? "opacity-60" : "active:bg-brand-hover"
            )}
          >
            {isBusy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <View
                className={cn(
                  "w-2 h-2 rounded-full",
                  nextVisual ? nextVisual.dotClass : "bg-ink-inverse"
                )}
              />
            )}
            <Text className="text-xs font-semibold text-ink-inverse">
              Cập nhật
            </Text>
            <ChevronDown size={13} color="#FFFFFF" strokeWidth={2.2} />
          </Pressable>
        ) : null}

        {archivable ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onRequestArchive(order);
            }}
            disabled={isBusy}
            accessibilityRole="button"
            accessibilityLabel={`Lưu trữ đơn ${displayCode}`}
            className={cn(
              "min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl border border-line bg-canvas px-3 py-2",
              isBusy ? "opacity-55" : "active:opacity-80"
            )}
          >
            {isBusy ? (
              <ActivityIndicator size="small" color="#5A5D68" />
            ) : (
              <Archive size={14} color="#5A5D68" strokeWidth={2} />
            )}
            <Text className="text-xs font-semibold text-ink-2">Lưu trữ</Text>
          </Pressable>
        ) : null}

        {viewMode === "archived" ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onRequestRestore(order);
            }}
            disabled={isBusy}
            accessibilityRole="button"
            accessibilityLabel={`Khôi phục đơn ${displayCode}`}
            className={cn(
              "min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl border border-success/35 bg-success-soft px-3.5 py-2",
              isBusy ? "opacity-55" : "active:opacity-80"
            )}
          >
            {isBusy ? (
              <ActivityIndicator size="small" color="#15803D" />
            ) : (
              <ArchiveRestore size={14} color="#15803D" strokeWidth={2} />
            )}
            <Text className="text-xs font-bold text-success">Khôi phục</Text>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

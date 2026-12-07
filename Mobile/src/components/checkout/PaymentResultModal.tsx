import React from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Home,
  RefreshCw,
  X,
  XCircle,
} from "lucide-react-native";
import { formatVND } from "@/lib/formatters";
import { formatPaymentMethodLabel } from "@/lib/checkout-storage";
import type { PaymentGatewayStatus } from "@/types/checkout";

export interface PaymentResultModalProps {
  isOpen: boolean;
  isChecking: boolean;
  status: PaymentGatewayStatus;
  title: string;
  description: string;
  failureReason?: string;
  orderCode: string;
  paymentMethod?: string | null;
  totalAmount?: number | null;
  hasPaymentUrl?: boolean;
  onCloseToDetails: () => void;
  onRetryStatus: () => void;
  onReopenGateway?: () => void;
}

export function PaymentResultModal({
  isOpen,
  isChecking,
  status,
  title,
  description,
  failureReason,
  orderCode,
  paymentMethod,
  totalAmount,
  hasPaymentUrl = false,
  onCloseToDetails,
  onRetryStatus,
  onReopenGateway,
}: PaymentResultModalProps) {
  const router = useRouter();
  const isCompleted = status === "COMPLETED";
  const isFailed = status === "FAILED";

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isChecking) onCloseToDetails();
      }}
    >
      <View className="flex-1 items-center justify-center bg-ink/55 px-4">
        <View className="w-full max-w-[440px] rounded-2xl border border-line bg-surface p-6 relative">
          {!isChecking ? (
            <Pressable
              onPress={onCloseToDetails}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Đóng thông báo"
              className="absolute right-4 top-4 w-9 h-9 rounded-lg items-center justify-center active:bg-surface-subtle z-10"
            >
              <X size={18} color="#6B6E78" />
            </Pressable>
          ) : null}

          {isChecking ? (
            <View className="py-4 items-center gap-4">
              <View className="w-16 h-16 rounded-full bg-tech-soft items-center justify-center">
                <ActivityIndicator size="large" color="#0284C7" />
              </View>
              <View className="items-center gap-1.5">
                <Text className="text-lg font-bold text-ink text-center">
                  Đang kiểm tra kết quả thanh toán...
                </Text>
                <Text className="text-sm text-ink-2 text-center leading-5">
                  Hệ thống Phone Store đang đối soát trạng thái giao dịch{" "}
                  {orderCode ? (
                    <Text className="font-mono font-semibold text-ink">
                      {orderCode}
                    </Text>
                  ) : null}{" "}
                  với cổng thanh toán. Vui lòng đợi trong giây lát.
                </Text>
              </View>
            </View>
          ) : (
            <View className="gap-4">
              {/* Icon & Heading */}
              <View className="items-center gap-2.5 pt-1">
                <View
                  className={`w-16 h-16 rounded-full items-center justify-center ${
                    isCompleted
                      ? "bg-checkout-success-soft"
                      : isFailed
                        ? "bg-checkout-error-soft"
                        : "bg-warn-soft"
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 size={34} color="#059669" />
                  ) : isFailed ? (
                    <XCircle size={34} color="#DC2626" />
                  ) : (
                    <Clock size={34} color="#B45309" />
                  )}
                </View>

                <Text
                  className={`text-xl font-bold text-center ${
                    isCompleted
                      ? "text-checkout-success"
                      : isFailed
                        ? "text-checkout-error"
                        : "text-ink"
                  }`}
                >
                  {title}
                </Text>

                <Text className="text-sm text-ink-2 text-center leading-5">
                  {description}
                </Text>
              </View>

              {/* Failure reason box */}
              {isFailed && failureReason ? (
                <View className="rounded-xl border border-checkout-error/30 bg-checkout-error-soft px-4 py-3">
                  <Text className="text-xs font-medium text-checkout-error leading-4">
                    {failureReason}
                  </Text>
                </View>
              ) : null}

              {/* Order Summary Strip */}
              <View className="rounded-xl border border-line bg-surface-subtle p-3.5 gap-2">
                {orderCode ? (
                  <View className="flex-row items-center justify-between gap-3">
                    <Text className="text-sm text-ink-2">Mã đơn hàng</Text>
                    <Text className="text-sm font-mono font-bold text-ink">
                      {orderCode}
                    </Text>
                  </View>
                ) : null}

                {paymentMethod ? (
                  <View className="flex-row items-center justify-between gap-3">
                    <Text className="text-sm text-ink-2">Phương thức</Text>
                    <Text className="text-sm font-semibold text-tech">
                      {formatPaymentMethodLabel(paymentMethod)}
                    </Text>
                  </View>
                ) : null}

                {typeof totalAmount === "number" && totalAmount > 0 ? (
                  <View className="flex-row items-center justify-between gap-3 border-t border-line pt-2">
                    <Text className="text-sm font-semibold text-ink">
                      Tổng thanh toán
                    </Text>
                    <Text className="text-base font-bold text-ink">
                      {formatVND(totalAmount)}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Action Buttons */}
              {isCompleted ? (
                <View className="gap-2.5">
                  <Pressable
                    onPress={onCloseToDetails}
                    accessibilityRole="button"
                    className="min-h-[46px] rounded-xl bg-checkout-success px-4 py-2.5 flex-row items-center justify-center gap-2 active:opacity-90"
                  >
                    <FileText size={16} color="#FFFFFF" />
                    <Text className="text-sm font-bold text-ink-inverse">
                      Xem chi tiết xác nhận đơn hàng
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      onCloseToDetails();
                      router.replace("/(tabs)");
                    }}
                    accessibilityRole="button"
                    className="min-h-[44px] rounded-xl border border-line bg-surface px-4 py-2.5 flex-row items-center justify-center gap-2 active:bg-surface-subtle"
                  >
                    <Home size={16} color="#1E1E24" />
                    <Text className="text-sm font-semibold text-ink">
                      Về trang chủ
                    </Text>
                  </Pressable>
                </View>
              ) : isFailed ? (
                <View className="gap-2.5">
                  <Pressable
                    onPress={() => {
                      onCloseToDetails();
                      router.replace("/checkout" as never);
                    }}
                    accessibilityRole="button"
                    className="min-h-[46px] rounded-xl bg-tech px-4 py-2.5 flex-row items-center justify-center gap-2 active:bg-tech-hover"
                  >
                    <ArrowLeft size={16} color="#FFFFFF" />
                    <Text className="text-sm font-bold text-ink-inverse">
                      Quay lại trang thanh toán
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      onCloseToDetails();
                      router.replace("/(tabs)");
                    }}
                    accessibilityRole="button"
                    className="min-h-[44px] rounded-xl border border-line bg-surface px-4 py-2.5 flex-row items-center justify-center gap-2 active:bg-surface-subtle"
                  >
                    <Home size={16} color="#1E1E24" />
                    <Text className="text-sm font-semibold text-ink">
                      Về trang chủ
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View className="gap-2.5">
                  <Pressable
                    onPress={onRetryStatus}
                    accessibilityRole="button"
                    className="min-h-[46px] rounded-xl bg-tech px-4 py-2.5 flex-row items-center justify-center gap-2 active:bg-tech-hover"
                  >
                    <RefreshCw size={16} color="#FFFFFF" />
                    <Text className="text-sm font-bold text-ink-inverse">
                      Kiểm tra lại trạng thái
                    </Text>
                  </Pressable>

                  {hasPaymentUrl && onReopenGateway ? (
                    <Pressable
                      onPress={onReopenGateway}
                      accessibilityRole="button"
                      className="min-h-[44px] rounded-xl border border-tech bg-tech-soft px-4 py-2.5 flex-row items-center justify-center gap-2 active:opacity-80"
                    >
                      <ExternalLink size={16} color="#0284C7" />
                      <Text className="text-sm font-bold text-tech">
                        Mở lại cổng thanh toán
                      </Text>
                    </Pressable>
                  ) : null}

                  <View className="flex-row gap-2.5">
                    <Pressable
                      onPress={onCloseToDetails}
                      accessibilityRole="button"
                      className="flex-1 min-h-[44px] rounded-xl border border-line bg-surface px-3 py-2 flex-row items-center justify-center gap-1.5 active:bg-surface-subtle"
                    >
                      <FileText size={15} color="#1E1E24" />
                      <Text className="text-xs font-semibold text-ink">
                        Chi tiết đơn
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        onCloseToDetails();
                        router.replace("/(tabs)");
                      }}
                      accessibilityRole="button"
                      className="flex-1 min-h-[44px] rounded-xl border border-line bg-surface px-3 py-2 flex-row items-center justify-center gap-1.5 active:bg-surface-subtle"
                    >
                      <Home size={15} color="#1E1E24" />
                      <Text className="text-xs font-semibold text-ink">
                        Về trang chủ
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

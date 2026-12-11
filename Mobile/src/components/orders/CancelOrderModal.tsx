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
import { AlertTriangle, X } from "lucide-react-native";
import { AuthAlert } from "@/components/auth";
import { cancelCustomerOrderApi } from "@/api/customer-orders";
import {
  CANCEL_REASON_SUGGESTIONS,
  type CustomerOrderSummary,
} from "@/types/customer-order";
import { cn } from "@/lib/utils";

export interface CancelOrderModalProps {
  visible: boolean;
  order: CustomerOrderSummary | null;
  onClose: () => void;
  onSuccess: (updatedOrder: CustomerOrderSummary) => void;
}

export function CancelOrderModal({
  visible,
  order,
  onClose,
  onSuccess,
}: CancelOrderModalProps) {
  if (!visible || !order) return null;

  return (
    <CancelOrderModalContent
      key={order.id}
      order={order}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

interface CancelOrderModalContentProps {
  order: CustomerOrderSummary;
  onClose: () => void;
  onSuccess: (updatedOrder: CustomerOrderSummary) => void;
}

function CancelOrderModalContent({
  order,
  onClose,
  onSuccess,
}: CancelOrderModalContentProps) {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (isSubmitting) return;

    const trimmed = reason.trim();
    if (!trimmed) {
      setError("Vui lòng chọn hoặc nhập lý do hủy đơn hàng.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const res = await cancelCustomerOrderApi(order.id, trimmed);
    setIsSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onSuccess(res.data);
  };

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
              <View className="w-10 h-10 rounded-xl bg-danger-soft items-center justify-center shrink-0">
                <AlertTriangle size={20} color="#B91C1C" strokeWidth={2} />
              </View>
              <View className="flex-1">
                <Text className="text-base font-bold text-ink">
                  Xác nhận hủy đơn hàng
                </Text>
                <Text className="text-xs text-ink-2 mt-0.5">
                  Mã đơn:{" "}
                  <Text className="font-mono font-semibold text-ink">
                    {order.codeCart || `#${order.id}`}
                  </Text>
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityLabel="Đóng hộp thoại hủy đơn"
              className="w-8 h-8 rounded-full border border-line bg-surface-subtle items-center justify-center active:opacity-75"
            >
              <X size={16} color="#5A5D68" strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, gap: 16 }}
          >
            <View className="rounded-xl border border-warn/25 bg-warn-soft/60 px-3.5 py-2.5">
              <Text className="text-xs leading-5 text-ink">
                Yêu cầu hủy đơn chỉ áp dụng khi đơn ở trạng thái{" "}
                <Text className="font-bold">Chờ xác nhận</Text>. Sau khi gửi,
                đơn hàng sẽ chuyển sang trạng thái chờ cửa hàng xử lý hủy.
              </Text>
            </View>

            {error ? (
              <AuthAlert variant="danger" title="Không thể hủy đơn">
                {error}
              </AuthAlert>
            ) : null}

            <View className="gap-2">
              <Text className="text-xs font-bold uppercase tracking-wider text-ink-2">
                Chọn nhanh lý do
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {CANCEL_REASON_SUGGESTIONS.map((suggestion) => {
                  const selected = reason.trim() === suggestion;
                  return (
                    <Pressable
                      key={suggestion}
                      disabled={isSubmitting}
                      onPress={() => {
                        setReason(suggestion);
                        if (error) setError(null);
                      }}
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
                Lý do hủy đơn <Text className="text-danger">*</Text>
              </Text>
              <TextInput
                multiline
                numberOfLines={3}
                value={reason}
                onChangeText={(text) => {
                  setReason(text);
                  if (error) setError(null);
                }}
                editable={!isSubmitting}
                placeholder="Nhập lý do bạn muốn hủy đơn hàng này..."
                placeholderTextColor="#8E9099"
                maxLength={500}
                textAlignVertical="top"
                className="min-h-[92px] rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink"
              />
              <Text className="text-right text-[11px] text-ink-3">
                {reason.length}/500 ký tự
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
                onPress={() => void handleSubmit()}
                disabled={isSubmitting}
                accessibilityRole="button"
                className={cn(
                  "flex-1 min-h-[44px] rounded-xl bg-danger items-center justify-center flex-row gap-2",
                  isSubmitting ? "opacity-60" : "active:opacity-85"
                )}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : null}
                <Text className="text-sm font-bold text-ink-inverse">
                  {isSubmitting ? "Đang gửi..." : "Gửi yêu cầu hủy đơn"}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

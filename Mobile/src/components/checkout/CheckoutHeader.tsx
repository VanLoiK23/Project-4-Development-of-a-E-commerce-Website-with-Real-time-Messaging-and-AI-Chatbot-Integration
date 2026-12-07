import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, Clock, ShieldCheck } from "lucide-react-native";

export interface CheckoutHeaderProps {
  itemCount?: number;
  isDirect?: boolean;
  onBack?: () => void;
}

export function CheckoutHeader({
  itemCount,
  isDirect = false,
  onBack,
}: CheckoutHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(isDirect ? "/(tabs)/products" : "/(tabs)/cart");
    }
  };

  return (
    <View className="gap-3">
      {/* Top Navigation Bar */}
      <View className="bg-brand px-4 py-3 flex-row items-center justify-between">
        <Pressable
          onPress={handleBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          className="flex-row items-center gap-2 py-1 pr-3 active:opacity-75"
        >
          <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.2} />
          <Text className="text-base font-bold text-ink-inverse">
            Thanh toán
          </Text>
        </Pressable>

        <View className="flex-row items-center gap-2">
          {isDirect ? (
            <View className="px-2.5 py-1 rounded-full bg-ai-soft">
              <Text className="text-[11px] font-bold text-ai-ink">
                Mua ngay
              </Text>
            </View>
          ) : null}

          {typeof itemCount === "number" && itemCount > 0 ? (
            <View className="px-2.5 py-1 rounded-full bg-brand-hover">
              <Text className="text-[11px] font-semibold text-ink-inverse">
                {itemCount} sản phẩm
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Brand & 15-minute Hold Notice */}
      <View className="mx-4 rounded-2xl border border-line bg-surface p-4 gap-2.5">
        <View className="flex-row items-center gap-2">
          <View className="flex-row items-center gap-1.5 rounded-full bg-tech-soft px-3 py-1">
            <ShieldCheck size={14} color="#0284C7" strokeWidth={2.2} />
            <Text className="text-xs font-semibold text-tech">
              Phone Store · Thiết bị công nghệ chính hãng
            </Text>
          </View>
        </View>

        <View className="flex-row items-start gap-2 rounded-xl border border-line bg-surface-subtle p-3">
          <View className="mt-0.5">
            <Clock size={14} color="#0284C7" strokeWidth={2} />
          </View>
          <Text className="flex-1 text-xs text-ink-2 leading-4">
            Lưu ý: Đơn hàng thanh toán online (MoMo / VNPay) được giữ tồn kho
            tối đa <Text className="font-bold text-ink">15 phút</Text> trước
            khi tự động hủy nếu chưa hoàn tất.
          </Text>
        </View>
      </View>
    </View>
  );
}

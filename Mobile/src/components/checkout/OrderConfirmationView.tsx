import React, { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft } from "lucide-react-native";
import { Pressable, Text } from "react-native";
import { readLatestCodOrderSnapshot } from "@/lib/checkout-storage";
import { OrderConfirmationContent } from "@/components/checkout/OrderConfirmationContent";
import type { PendingOrderSnapshot } from "@/types/checkout";

export function OrderConfirmationView() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    orderId?: string;
    codeCart?: string;
    method?: string;
  }>();

  const orderIdParam =
    typeof params.orderId === "string" ? params.orderId : null;
  const codeCartParam =
    typeof params.codeCart === "string" ? params.codeCart : null;
  const methodParam =
    typeof params.method === "string" && params.method ? params.method : "COD";

  const [snapshot, setSnapshot] = useState<PendingOrderSnapshot | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const stored = await readLatestCodOrderSnapshot();
      if (!active || !stored) return;
      if (orderIdParam && String(stored.orderId) !== orderIdParam) {
        return;
      }
      setSnapshot(stored);
    })();
    return () => {
      active = false;
    };
  }, [orderIdParam]);

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
      <View className="bg-brand px-4 py-3 flex-row items-center justify-between">
        <Pressable
          onPress={() => router.replace("/(tabs)")}
          hitSlop={8}
          accessibilityRole="button"
          className="flex-row items-center gap-2 py-1 pr-3 active:opacity-75"
        >
          <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.2} />
          <Text className="text-base font-bold text-ink-inverse">
            Xác nhận đơn hàng
          </Text>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        <OrderConfirmationContent
          status="COMPLETED"
          title="Đặt hàng thành công!"
          description="Cảm ơn bạn đã tin tưởng mua sắm tại Phone Store. Đơn hàng của bạn đã được tiếp nhận và sẽ sớm được xác nhận giao đến địa chỉ đã đăng ký."
          orderStatus={null}
          snapshot={snapshot}
          fallbackOrderId={orderIdParam}
          fallbackCodeCart={codeCartParam}
          fallbackMethod={methodParam}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

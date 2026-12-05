import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, Search, ShoppingCart, Smartphone } from "lucide-react-native";

export interface CustomerHeaderProps {
  cartCount?: number;
  onSearchPress?: () => void;
  onNotificationPress?: () => void;
  onCartPress?: () => void;
}

export function CustomerHeader({
  cartCount = 0,
  onSearchPress,
  onNotificationPress,
  onCartPress,
}: CustomerHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBrandPress = () => {
    router.navigate("/");
  };

  const handleSearchPress = () => {
    if (onSearchPress) {
      onSearchPress();
      return;
    }
    router.navigate("/products");
  };

  const handleCartPress = () => {
    if (onCartPress) {
      onCartPress();
      return;
    }
    router.navigate("/cart");
  };

  return (
    <View
      style={{ paddingTop: insets.top }}
      className="w-full bg-brand border-b border-brand-hover"
    >
      <View className="h-14 px-4 flex-row items-center justify-between">
        <Pressable
          onPress={handleBrandPress}
          accessibilityRole="button"
          accessibilityLabel="HVL Shop - Trang chủ"
          className="flex-row items-center py-1 pr-2 rounded-md active:opacity-80"
        >
          <View className="w-9 h-9 rounded-md bg-brand-hover border border-white/10 items-center justify-center mr-2.5">
            <Smartphone size={20} color="#FFFFFF" strokeWidth={2} />
          </View>
          <View>
            <Text className="text-lg font-bold tracking-tight text-ink-inverse leading-tight">
              HVL <Text className="font-extrabold text-white/90">Shop</Text>
            </Text>
            <Text className="text-[11px] text-white/60 leading-tight">
              Smartphone &amp; AI ABSA
            </Text>
          </View>
        </Pressable>

        <View className="flex-row items-center gap-1">
          <Pressable
            onPress={handleSearchPress}
            accessibilityRole="button"
            accessibilityLabel="Tìm kiếm sản phẩm"
            className="min-w-[44px] min-h-[44px] rounded-md items-center justify-center active:bg-brand-hover"
          >
            <Search size={20} color="#FFFFFF" strokeWidth={2} />
          </Pressable>

          <Pressable
            onPress={onNotificationPress}
            accessibilityRole="button"
            accessibilityLabel="Thông báo"
            className="min-w-[44px] min-h-[44px] rounded-md items-center justify-center active:bg-brand-hover"
          >
            <Bell size={20} color="#FFFFFF" strokeWidth={2} />
          </Pressable>

          <Pressable
            onPress={handleCartPress}
            accessibilityRole="button"
            accessibilityLabel={
              cartCount > 0 ? `Giỏ hàng, ${cartCount} sản phẩm` : "Giỏ hàng"
            }
            className="min-w-[44px] min-h-[44px] rounded-md items-center justify-center relative active:bg-brand-hover"
          >
            <ShoppingCart size={20} color="#FFFFFF" strokeWidth={2} />
            {cartCount > 0 && (
              <View className="absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-ai items-center justify-center">
                <Text className="text-[11px] font-bold text-ink leading-none">
                  {cartCount > 99 ? "99+" : cartCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

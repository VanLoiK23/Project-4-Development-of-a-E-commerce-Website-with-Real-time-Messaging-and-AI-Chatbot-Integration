import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ArrowRight,
  Check,
  LogIn,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
} from "lucide-react-native";
import { CustomerFooter } from "@/components/layout";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { formatVND } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";
import { formatCartItemVariant, type CartItemResponse } from "@/types/cart";

function CartItemThumb({ image }: { image?: string }) {
  const [imgError, setImgError] = useState(false);
  const uri = resolveMediaUrl(image, "/images/phones");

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
  return <Smartphone size={26} color="#8E9099" strokeWidth={1.6} />;
}

export default function CartScreen() {
  const router = useRouter();
  const { auth, isAppLoading: isAuthLoading } = useAuth();
  const {
    cart,
    cartCount,
    isLoading,
    isUpdating,
    updateQuantity,
    removeItem,
    clearCart,
    refreshCart,
  } = useCart();

  const [activeItemId, setActiveItemId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (auth.isAuthenticated) {
        void refreshCart();
      }
    }, [auth.isAuthenticated, refreshCart])
  );

  useEffect(() => {
    if (auth.isAuthenticated && !cart) {
      void refreshCart();
    }
  }, [auth.isAuthenticated, cart, refreshCart]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setErrorMessage(null);
    try {
      await refreshCart();
    } finally {
      setIsRefreshing(false);
    }
  };

  const confirmRemoveItem = (item: CartItemResponse) => {
    Alert.alert(
      "Xóa sản phẩm",
      `Bạn có chắc chắn muốn xóa ${item.productName || "sản phẩm này"} khỏi giỏ hàng?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: () => {
            void (async () => {
              setActiveItemId(item.id);
              setErrorMessage(null);
              try {
                const res = await removeItem(item.id);
                if (!res.ok && res.message) {
                  setErrorMessage(res.message);
                }
              } finally {
                setActiveItemId(null);
              }
            })();
          },
        },
      ]
    );
  };

  const confirmClearCart = () => {
    Alert.alert(
      "Xóa toàn bộ giỏ hàng",
      "Bạn có chắc chắn muốn xóa tất cả sản phẩm trong giỏ hàng?",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa tất cả",
          style: "destructive",
          onPress: () => {
            void (async () => {
              setIsClearing(true);
              setErrorMessage(null);
              try {
                const res = await clearCart();
                if (!res.ok && res.message) {
                  setErrorMessage(res.message);
                }
              } finally {
                setIsClearing(false);
              }
            })();
          },
        },
      ]
    );
  };

  const handleQuantityChange = async (
    item: CartItemResponse,
    delta: number
  ) => {
    const nextQty = item.soluong + delta;
    if (nextQty <= 0) {
      confirmRemoveItem(item);
      return;
    }

    setActiveItemId(item.id);
    setErrorMessage(null);
    try {
      const res = await updateQuantity(item.id, nextQty);
      if (!res.ok && res.message) {
        setErrorMessage(res.message);
      }
    } catch {
      setErrorMessage("Không thể cập nhật số lượng.");
    } finally {
      setActiveItemId(null);
    }
  };

  if (isAuthLoading || (isLoading && !cart)) {
    return (
      <ScrollView
        className="flex-1 bg-canvas"
        contentContainerStyle={{ padding: 16, gap: 16 }}
      >
        <View className="gap-2">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-24" />
        </View>
        <View className="rounded-2xl border border-line bg-surface p-4 gap-4">
          {[1, 2, 3].map((i) => (
            <View key={i} className="flex-row gap-3">
              <Skeleton className="w-20 h-20 rounded-xl" />
              <View className="flex-1 gap-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-8 w-28" />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    );
  }

  if (!auth.isAuthenticated) {
    return (
      <ScrollView
        className="flex-1 bg-canvas"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View className="flex-1 justify-center px-4 py-8">
          <View className="rounded-2xl border border-line bg-surface p-6 items-center gap-4">
            <View className="w-16 h-16 rounded-full bg-brand/10 items-center justify-center">
              <LogIn size={28} color="#1E1E24" />
            </View>
            <Text className="text-xl font-bold text-ink text-center">
              Vui lòng đăng nhập để xem giỏ hàng
            </Text>
            <Text className="text-sm text-ink-2 text-center leading-5">
              Đăng nhập vào tài khoản để xem các sản phẩm đã lưu, đồng bộ giỏ
              hàng và tiến hành đặt hàng nhanh chóng.
            </Text>
            <View className="w-full gap-2.5 pt-1">
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/(auth)/login",
                    params: { next: "/(tabs)/cart" },
                  })
                }
                accessibilityRole="button"
                className="min-h-[46px] rounded-xl bg-brand px-5 py-3 flex-row items-center justify-center gap-2 active:bg-brand-hover"
              >
                <LogIn size={16} color="#FFFFFF" />
                <Text className="text-sm font-bold text-ink-inverse">
                  Đăng nhập ngay
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.replace("/(tabs)/products")}
                accessibilityRole="button"
                className="min-h-[44px] rounded-xl border border-line bg-surface px-5 py-2.5 items-center justify-center active:bg-surface-subtle"
              >
                <Text className="text-sm font-semibold text-ink">
                  Tiếp tục mua sắm
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
        <CustomerFooter />
      </ScrollView>
    );
  }

  const items = cart?.items || [];
  const subtotal = cart?.totalPrice ?? 0;
  const shippingFee = cart?.feeShip ?? 0;
  const total = Math.max(0, subtotal + shippingFee);

  if (items.length === 0) {
    return (
      <ScrollView
        className="flex-1 bg-canvas"
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void handleRefresh()}
            tintColor="#1E1E24"
          />
        }
      >
        <View className="flex-1 px-4 py-6 justify-center">
          <EmptyState
            icon={ShoppingBag}
            title="Giỏ hàng của bạn đang trống"
            description="Hãy khám phá các dòng điện thoại mới nhất và thêm vào giỏ hàng nhé."
            actionLabel="Tiếp tục mua sắm"
            onAction={() => router.replace("/(tabs)/products")}
          />
        </View>
        <CustomerFooter />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void handleRefresh()}
          tintColor="#1E1E24"
        />
      }
    >
      <View className="px-4 py-5 gap-4">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-bold text-ink">Giỏ hàng</Text>
            <Text className="text-sm text-ink-2 mt-0.5">
              {cartCount > 0 ? `${cartCount} sản phẩm` : `${items.length} sản phẩm`}
            </Text>
          </View>

          <Pressable
            onPress={confirmClearCart}
            disabled={isClearing || isUpdating}
            accessibilityRole="button"
            className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface ${
              isClearing || isUpdating ? "opacity-50" : "active:bg-danger-soft"
            }`}
          >
            <Trash2 size={14} color="#B91C1C" />
            <Text className="text-xs font-semibold text-danger">
              {isClearing ? "Đang xóa..." : "Xóa tất cả"}
            </Text>
          </Pressable>
        </View>

        {errorMessage ? (
          <View className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 flex-row items-center justify-between gap-2">
            <Text className="flex-1 text-xs font-medium text-danger">
              {errorMessage}
            </Text>
            <Pressable onPress={() => setErrorMessage(null)}>
              <Text className="text-xs font-bold text-danger underline">
                Đóng
              </Text>
            </Pressable>
          </View>
        ) : null}

        <View className="rounded-2xl border border-line bg-surface overflow-hidden">
          {items.map((item, idx) => {
            const isItemBusy = activeItemId === item.id;
            const itemPrice = item.price ?? 0;
            const itemSubtotal = item.subtotal ?? itemPrice * item.soluong;
            const variantText = formatCartItemVariant(item);

            return (
              <View
                key={item.id}
                className={`p-4 flex-row gap-3 ${
                  idx > 0 ? "border-t border-line" : ""
                } ${isItemBusy ? "opacity-60" : ""}`}
              >
                <View className="w-20 h-20 rounded-xl border border-line bg-canvas p-1.5 items-center justify-center overflow-hidden">
                  <CartItemThumb image={item.image} />
                </View>

                <View className="flex-1 min-w-0 gap-1">
                  <View className="flex-row items-start justify-between gap-2">
                    <Text
                      numberOfLines={2}
                      className="flex-1 text-sm font-semibold text-ink"
                    >
                      {item.productName || "Sản phẩm"}
                    </Text>
                    <Pressable
                      onPress={() => confirmRemoveItem(item)}
                      disabled={isItemBusy || isUpdating}
                      hitSlop={6}
                      accessibilityRole="button"
                      className="p-1"
                    >
                      <Trash2 size={16} color="#8E9099" />
                    </Pressable>
                  </View>

                  <Text className="text-xs text-ink-2">{variantText}</Text>

                  <View className="flex-row items-center gap-1">
                    <Check size={12} color="#15803D" />
                    <Text className="text-xs font-medium text-success">
                      Còn hàng
                    </Text>
                  </View>

                  <View className="flex-row items-center justify-between mt-2">
                    <View className="flex-row items-center rounded-lg border border-line bg-surface h-9">
                      <Pressable
                        onPress={() => void handleQuantityChange(item, -1)}
                        disabled={isItemBusy || isUpdating}
                        className="w-9 h-9 items-center justify-center"
                      >
                        <Minus size={13} color="#5A5D68" />
                      </Pressable>
                      <View className="min-w-[30px] items-center justify-center">
                        {isItemBusy ? (
                          <ActivityIndicator size="small" color="#1E1E24" />
                        ) : (
                          <Text className="text-sm font-semibold text-ink">
                            {item.soluong}
                          </Text>
                        )}
                      </View>
                      <Pressable
                        onPress={() => void handleQuantityChange(item, 1)}
                        disabled={isItemBusy || isUpdating}
                        className="w-9 h-9 items-center justify-center"
                      >
                        <Plus size={13} color="#5A5D68" />
                      </Pressable>
                    </View>

                    <View className="items-end">
                      <Text className="text-sm font-bold text-ink">
                        {formatVND(itemSubtotal)}
                      </Text>
                      {item.soluong > 1 ? (
                        <Text className="text-[11px] text-ink-3">
                          {formatVND(itemPrice)}/cái
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Order Summary */}
        <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
          <Text className="text-base font-bold text-ink">Tóm tắt đơn hàng</Text>

          <View className="gap-2">
            <View className="flex-row justify-between">
              <Text className="text-sm text-ink-2">
                Tạm tính ({cartCount || items.length} sản phẩm)
              </Text>
              <Text className="text-sm font-semibold text-ink">
                {formatVND(subtotal)}
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-sm text-ink-2">Phí vận chuyển</Text>
              <Text
                className={`text-sm font-semibold ${
                  shippingFee === 0 ? "text-success" : "text-ink"
                }`}
              >
                {shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}
              </Text>
            </View>
          </View>

          <View className="border-t border-line pt-3 flex-row items-end justify-between">
            <View>
              <Text className="text-sm font-semibold text-ink">
                Tổng thanh toán
              </Text>
              <Text className="text-xs text-ink-3">Đã bao gồm VAT nếu có</Text>
            </View>
            <Text className="text-xl font-bold text-brand">
              {formatVND(total)}
            </Text>
          </View>

          <Pressable
            disabled={items.length === 0 || isUpdating}
            onPress={() =>
              router.push({
                pathname: "/checkout" as never,
                params: { mode: "cart" },
              })
            }
            accessibilityRole="button"
            className={`min-h-[48px] rounded-xl bg-brand px-5 py-3 flex-row items-center justify-center gap-2 ${
              items.length === 0 || isUpdating
                ? "opacity-50"
                : "active:bg-brand-hover"
            }`}
          >
            <Text className="text-sm font-bold text-ink-inverse">
              Tiến hành đặt hàng
            </Text>
            <ArrowRight size={16} color="#FFFFFF" />
          </Pressable>

          <View className="flex-row items-center justify-center gap-1.5">
            <ShieldCheck size={14} color="#15803D" />
            <Text className="text-xs text-ink-3">
              Bảo mật thanh toán &amp; bảo hành chính hãng
            </Text>
          </View>
        </View>
      </View>

      <CustomerFooter />
    </ScrollView>
  );
}

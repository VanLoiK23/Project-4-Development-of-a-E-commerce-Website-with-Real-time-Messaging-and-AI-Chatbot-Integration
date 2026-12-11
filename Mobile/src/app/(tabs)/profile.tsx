
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CheckCircle2,
  ChevronRight,
  LogIn,
  LogOut,
  Mail,
  Package,
  ShieldCheck,
  User as UserIcon,
  UserPlus,
} from "lucide-react-native";

import {
  AccountProfilePanel,
  AccountSection,
  AccountSectionTabs,
  ChangePasswordPanel,
} from "@/components/account";
import { AuthButton } from "@/components/auth";
import { CustomerFooter } from "@/components/layout";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/lib/formatters";

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { auth, isLoading, refreshSession, logout } = useAuth();

  const [activeSection, setActiveSection] =
    useState<AccountSection>("profile");

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);

    try {
      await refreshSession();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      "Đăng xuất",
      "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Đăng xuất",
          style: "destructive",
          onPress: () => {
            void logout();
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-canvas"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? insets.top + 57 : 0}
    >
      <ScrollView
        className="flex-1 bg-canvas"
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          auth.isAuthenticated ? (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void handleRefresh()}
            />
          ) : undefined
        }
      >
        <View className="flex-1 px-4 py-5 gap-4">
          {isLoading && !auth.user ? (
            <View className="bg-surface rounded-2xl border border-line p-8 items-center justify-center gap-3">
              <ActivityIndicator size="large" color="#1E1E24" />
              <Text className="text-sm text-ink-2">
                Đang kiểm tra phiên đăng nhập...
              </Text>
            </View>
          ) : auth.isAuthenticated && auth.user ? (
            <View className="gap-4">
              <View className="bg-surface rounded-2xl border border-line p-5 gap-4">
                <View className="flex-row items-center gap-3.5">
                  <View className="w-14 h-14 rounded-full bg-brand items-center justify-center">
                    <UserIcon size={26} color="#FFFFFF" strokeWidth={2} />
                  </View>

                  <View className="flex-1">
                    <Text
                      className="text-lg font-bold text-ink"
                      numberOfLines={1}
                    >
                      {auth.user.fullName ||
                        auth.user.username ||
                        "Thành viên"}
                    </Text>

                    <Text
                      className="text-sm text-ink-2"
                      numberOfLines={1}
                    >
                      {auth.user.email}
                    </Text>

                    <View className="flex-row items-center gap-2 mt-1.5">
                      {auth.user.emailVerified ? (
                        <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full bg-success-soft">
                          <CheckCircle2
                            size={12}
                            color="#15803D"
                            strokeWidth={2.5}
                          />
                          <Text className="text-[11px] font-semibold text-success">
                            Đã xác thực
                          </Text>
                        </View>
                      ) : null}

                      <View className="px-2 py-0.5 rounded-full bg-surface-subtle">
                        <Text className="text-[11px] font-medium text-ink-2 uppercase">
                          {String(auth.user.role)}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View className="border-t border-line pt-3.5 gap-2.5">
                  <View className="flex-row items-center gap-2.5">
                    <Mail size={16} color="#5A5D68" strokeWidth={2} />

                    <Text className="text-sm text-ink-2 flex-1">
                      Email:{" "}
                      <Text className="font-medium text-ink">
                        {auth.user.email}
                      </Text>
                    </Text>
                  </View>

                  {auth.user.username ? (
                    <View className="flex-row items-center gap-2.5">
                      <ShieldCheck
                        size={16}
                        color="#5A5D68"
                        strokeWidth={2}
                      />

                      <Text className="text-sm text-ink-2 flex-1">
                        Tên đăng nhập:{" "}
                        <Text className="font-medium text-ink">
                          {auth.user.username}
                        </Text>
                      </Text>
                    </View>
                  ) : null}

                  {auth.user.createdAt ? (
                    <View className="flex-row items-center gap-2.5">
                      <UserIcon
                        size={16}
                        color="#5A5D68"
                        strokeWidth={2}
                      />

                      <Text className="text-sm text-ink-2 flex-1">
                        Tham gia:{" "}
                        <Text className="font-medium text-ink">
                          {formatDate(String(auth.user.createdAt))}
                        </Text>
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <Pressable
                onPress={() => router.push("/orders" as never)}
                accessibilityRole="button"
                accessibilityLabel="Quản lý đơn hàng"
                className="bg-surface rounded-2xl border border-line p-4 flex-row items-center gap-3.5 active:bg-surface-subtle"
              >
                <View className="w-11 h-11 rounded-xl bg-brand items-center justify-center shrink-0">
                  <Package size={21} color="#FFFFFF" strokeWidth={2} />
                </View>

                <View className="flex-1 min-w-0">
                  <Text className="text-base font-bold text-ink">
                    Quản lý đơn hàng
                  </Text>
                  <Text className="text-xs text-ink-2 mt-0.5" numberOfLines={1}>
                    Theo dõi trạng thái, chi tiết, hủy đơn &amp; đánh giá
                  </Text>
                </View>

                <ChevronRight size={20} color="#5A5D68" strokeWidth={2} />
              </Pressable>

              <AccountSectionTabs
                activeSection={activeSection}
                onChange={setActiveSection}
              />

              {activeSection === "profile" ? (
                <AccountProfilePanel
                  onSwitchToPassword={() => setActiveSection("password")}
                />
              ) : (
                <ChangePasswordPanel />
              )}

              <Pressable
                onPress={handleLogout}
                accessibilityRole="button"
                className="min-h-[48px] bg-surface border border-danger rounded-xl px-4 flex-row items-center justify-center gap-2 active:bg-danger-soft"
              >
                <LogOut size={18} color="#B91C1C" strokeWidth={2} />

                <Text className="text-base font-semibold text-danger">
                  Đăng xuất
                </Text>
              </Pressable>
            </View>
          ) : (
            <View className="bg-surface rounded-2xl border border-line p-6 items-center gap-4">
              <View className="w-16 h-16 rounded-full bg-surface-subtle border border-line items-center justify-center">
                <UserIcon size={28} color="#1E1E24" strokeWidth={2} />
              </View>

              <View className="items-center gap-1.5">
                <Text className="text-xl font-bold text-ink text-center">
                  Chào mừng đến với Phone Store
                </Text>

                <Text className="text-sm text-ink-2 text-center leading-5">
                  Đăng nhập để theo dõi đơn hàng, đồng bộ giỏ hàng và nhận gợi
                  ý smartphone cá nhân hóa từ trợ lý AI.
                </Text>
              </View>

              <View className="w-full gap-3 pt-1">
                <AuthButton
                  variant="primary"
                  onPress={() => router.push("/(auth)/login")}
                >
                  <View className="flex-row items-center gap-2">
                    <LogIn size={18} color="#FFFFFF" strokeWidth={2} />
                    <Text className="text-base font-semibold text-ink-inverse">
                      Đăng nhập
                    </Text>
                  </View>
                </AuthButton>

                <AuthButton
                  variant="secondary"
                  onPress={() => router.push("/(auth)/register")}
                >
                  <View className="flex-row items-center gap-2">
                    <UserPlus size={18} color="#1E1E24" strokeWidth={2} />
                    <Text className="text-base font-medium text-ink">
                      Tạo tài khoản mới
                    </Text>
                  </View>
                </AuthButton>
              </View>
            </View>
          )}
        </View>

        <CustomerFooter />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

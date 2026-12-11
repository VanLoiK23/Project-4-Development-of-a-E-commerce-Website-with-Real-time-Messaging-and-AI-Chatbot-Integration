import React from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LogOut, ShieldCheck } from "lucide-react-native";
import { useAuth } from "@/context/AuthContext";
import { ADMIN_HOME_ROUTE } from "@/lib/auth-redirect";

export interface AdminHeaderProps {
  title: string;
  subtitle?: string;
}

export function AdminHeader({
  title,
  subtitle = "Phone Store • Quản trị",
}: AdminHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { logout } = useAuth();

  const handleBrandPress = () => {
    router.navigate(ADMIN_HOME_ROUTE as Href);
  };

  const handleLogoutPress = () => {
    Alert.alert(
      "Đăng xuất",
      "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản quản trị?",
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
    <View
      style={{ paddingTop: insets.top }}
      className="w-full bg-brand border-b border-brand-hover"
    >
      <View className="h-14 px-4 flex-row items-center justify-between">
        <Pressable
          onPress={handleBrandPress}
          accessibilityRole="button"
          accessibilityLabel={`Phone Store Quản trị - ${title}`}
          className="flex-1 min-w-0 flex-row items-center py-1 pr-2 mr-2 rounded-md active:opacity-80"
        >
          <View className="w-9 h-9 rounded-md bg-brand-hover border border-white/10 items-center justify-center mr-2.5 shrink-0">
            <ShieldCheck size={20} color="#FFFFFF" strokeWidth={2} />
          </View>
          <View className="flex-1 min-w-0">
            <Text
              className="text-[17px] font-bold tracking-tight text-ink-inverse leading-tight"
              numberOfLines={1}
            >
              {title}
            </Text>
            <Text
              className="text-[11px] text-white/60 leading-tight"
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={handleLogoutPress}
          accessibilityRole="button"
          accessibilityLabel="Đăng xuất"
          className="min-w-[44px] min-h-[44px] rounded-md items-center justify-center active:bg-brand-hover shrink-0"
        >
          <LogOut size={20} color="#FFFFFF" strokeWidth={2} />
        </Pressable>
      </View>
    </View>
  );
}

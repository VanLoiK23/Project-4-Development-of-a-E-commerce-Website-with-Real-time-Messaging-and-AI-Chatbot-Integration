import React from "react";
import {
  ActivityIndicator,
  Platform,
  Text,
  View,
  type ColorValue,
} from "react-native";
import { Redirect, Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  LayoutDashboard,
  MessageSquare,
  MessagesSquare,
  Package,
  Smartphone,
} from "lucide-react-native";
import { AdminHeader } from "@/components/layout";
import { useAuth } from "@/context/AuthContext";
import {
  CUSTOMER_HOME_ROUTE,
  LOGIN_ROUTE,
  isActiveAdminUser,
} from "@/lib/auth-redirect";

interface AdminTabIconProps {
  focused: boolean;
  color: ColorValue | null;
  IconComponent: React.ComponentType<{
    size?: number;
    color?: ColorValue;
    strokeWidth?: number;
  }>;
}

function AdminCircleTabIcon({
  focused,
  color,
  IconComponent,
}: AdminTabIconProps) {
  return (
    <View
      style={[
        {
          width: 40,
          height: 40,
          borderRadius: 20,
          alignItems: "center",
          justifyContent: "center",
        },
        focused && {
          backgroundColor: "#1E1E24",
          transform: [{ translateY: -6 }],
          ...Platform.select({
            ios: {
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.18,
              shadowRadius: 6,
            },
            android: {
              elevation: 6,
            },
          }),
        },
      ]}
    >
      <IconComponent
        size={focused ? 21 : 20}
        color={focused ? "#FFFFFF" : (color ?? "#8E9099")}
        strokeWidth={focused ? 2.4 : 2}
      />
    </View>
  );
}

function renderCompactTabLabel(label: string) {
  return function CompactTabLabel({
    focused,
    color,
  }: {
    focused: boolean;
    color: ColorValue | null;
  }) {
    return (
      <Text
        numberOfLines={1}
        allowFontScaling={false}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={{
          fontSize: 10.5,
          fontWeight: focused ? "700" : "600",
          color: color ?? "#8E9099",
          marginTop: 2,
          textAlign: "center",
        }}
      >
        {label}
      </Text>
    );
  };
}

export default function AdminTabsLayout() {
  const insets = useSafeAreaInsets();
  const { auth, isLoading } = useAuth();
  const isAdmin = auth.isAuthenticated && isActiveAdminUser(auth.user);

  if (isLoading && !auth.user) {
    return (
      <View className="flex-1 bg-canvas items-center justify-center gap-3 px-6">
        <ActivityIndicator size="large" color="#1E1E24" />
        <Text className="text-sm text-ink-2 text-center">
          Đang kiểm tra quyền truy cập quản trị...
        </Text>
      </View>
    );
  }

  if (!auth.isAuthenticated || !auth.user) {
    return <Redirect href={LOGIN_ROUTE} />;
  }

  if (!isAdmin) {
    return <Redirect href={CUSTOMER_HOME_ROUTE} />;
  }

  return (
    <View className="flex-1 bg-canvas">
      <Tabs
        screenOptions={({ route }) => ({
          header: ({ options }) => (
            <AdminHeader title={options.title ?? "Quản trị"} />
          ),

          tabBarActiveTintColor: "#1E1E24",
          tabBarInactiveTintColor: "#8E9099",
          tabBarAllowFontScaling: false,

          tabBarStyle: {
            backgroundColor: "#FFFFFF",
            borderTopColor: "#D8DCE2",
            borderTopWidth: 1,
            height: 64 + insets.bottom,
            paddingTop: 6,
            paddingBottom: Math.max(insets.bottom, 8),
            paddingHorizontal: 4,
            overflow: "visible",
          },
        })}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Tổng quan",
            tabBarLabel: renderCompactTabLabel("Tổng quan"),
            tabBarAccessibilityLabel: "Tổng quan",
            tabBarIcon: ({ focused, color }) => (
              <AdminCircleTabIcon
                focused={focused}
                color={color}
                IconComponent={LayoutDashboard}
              />
            ),
          }}
        />
        {/* <Tabs.Screen
          name="admin-orders"
          options={{
            title: "Đơn hàng",
            tabBarLabel: renderCompactTabLabel("Đơn hàng"),
            tabBarAccessibilityLabel: "Đơn hàng",
            tabBarIcon: ({ focused, color }) => (
              <AdminCircleTabIcon
                focused={focused}
                color={color}
                IconComponent={Package}
              />
            ),
          }}
        /> */}
        <Tabs.Screen
          name="admin-orders"
          options={{
            title: "Đơn hàng",
            tabBarLabel: renderCompactTabLabel("Đơn hàng"),
            tabBarAccessibilityLabel: "Đơn hàng",
            tabBarIcon: ({ focused, color }) => (
              <AdminCircleTabIcon
                focused={focused}
                color={color}
                IconComponent={Package}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="products"
          options={{
            title: "Sản phẩm",
            tabBarLabel: renderCompactTabLabel("Sản phẩm"),
            tabBarAccessibilityLabel: "Sản phẩm",
            tabBarIcon: ({ focused, color }) => (
              <AdminCircleTabIcon
                focused={focused}
                color={color}
                IconComponent={Smartphone}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="comments"
          options={{
            title: "Bình luận",
            tabBarLabel: renderCompactTabLabel("Bình luận"),
            tabBarAccessibilityLabel: "Bình luận",
            tabBarIcon: ({ focused, color }) => (
              <AdminCircleTabIcon
                focused={focused}
                color={color}
                IconComponent={MessageSquare}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="admin-chat"
          options={{
            title: "Nhắn tin khách hàng",
            tabBarLabel: renderCompactTabLabel("Nhắn tin"),
            tabBarAccessibilityLabel: "Nhắn tin khách hàng",
            tabBarIcon: ({ focused, color }) => (
              <AdminCircleTabIcon
                focused={focused}
                color={color}
                IconComponent={MessagesSquare}
              />
            ),
          }}
        />
        {/* <Tabs.Screen
          name="admin-chat"
          options={{
            href: null,
            headerShown: false,
            tabBarStyle: { display: "none" },
          }}
        />
        <Tabs.Screen
          name="order-detail"
          options={{
            href: null,
            headerShown: false,
            tabBarStyle: { display: "none" },
          }}
        /> */}
      </Tabs>
    </View>
  );
}

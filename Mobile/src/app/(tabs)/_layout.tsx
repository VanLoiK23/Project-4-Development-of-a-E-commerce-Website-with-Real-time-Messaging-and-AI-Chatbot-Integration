import React from "react";
import { View, Platform, type ColorValue } from "react-native"; import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Home,
  MessageSquare,
  ShoppingCart,
  Smartphone,
  User,
} from "lucide-react-native";
import { CustomerHeader } from "@/components/layout";
import { CompareBar } from "@/components/product/CompareBar";
import { useCart } from "@/context/CartContext";

interface TabIconProps {
  focused: boolean;
  color: ColorValue | null;
  size: number;
  IconComponent: React.ComponentType<{
    size?: number;
    color?: ColorValue;
    strokeWidth?: number;
  }>;
}

function ActiveCircleTabIcon({
  focused,
  color,
  size,
  IconComponent,
}: TabIconProps) {
  return (
    <View
      style={[
        {
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
        },
        focused && {
          backgroundColor: "#1E1E24",
          transform: [{ translateY: -8 }],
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
        size={focused ? size + 1 : size}
        color={focused ? "#FFFFFF" : color}
        strokeWidth={focused ? 2.4 : 2}
      />
    </View>
  );
}

export default function CustomerTabsLayout() {
  const insets = useSafeAreaInsets();
  const { cartCount } = useCart();

  return (
    <View className="flex-1">
      <Tabs
        screenOptions={{
          header: () => <CustomerHeader cartCount={cartCount} />,
          tabBarActiveTintColor: "#1E1E24",
          tabBarInactiveTintColor: "#8E9099",
          tabBarStyle: {
            backgroundColor: "#FFFFFF",
            borderTopColor: "#D8DCE2",
            borderTopWidth: 1,
            height: 64 + insets.bottom,
            paddingTop: 6,
            paddingBottom: Math.max(insets.bottom, 8),
            overflow: "visible",
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "600",
            marginTop: 2,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Trang chủ",
            tabBarIcon: ({ focused, color, size }) => (
              <ActiveCircleTabIcon
                focused={focused}
                color={color}
                size={size}
                IconComponent={Home}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="products"
          options={{
            title: "Sản phẩm",
            tabBarIcon: ({ focused, color, size }) => (
              <ActiveCircleTabIcon
                focused={focused}
                color={color}
                size={size}
                IconComponent={Smartphone}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="cart"
          options={{
            title: "Giỏ hàng",
            tabBarIcon: ({ focused, color, size }) => (
              <ActiveCircleTabIcon
                focused={focused}
                color={color}
                size={size}
                IconComponent={ShoppingCart}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="chat"
          options={{
            title: "Tư vấn",
            tabBarIcon: ({ focused, color, size }) => (
              <ActiveCircleTabIcon
                focused={focused}
                color={color}
                size={size}
                IconComponent={MessageSquare}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: "Tài khoản",
            tabBarIcon: ({ focused, color, size }) => (
              <ActiveCircleTabIcon
                focused={focused}
                color={color}
                size={size}
                IconComponent={User}
              />
            ),
          }}
        />
        {/* <Tabs.Screen
          name="chat-admin"
          options={{
            href: null,
            headerShown: false,
            tabBarStyle: { display: "none" },
          }}
        /> */}
        {/* <Tabs.Screen
          name="chat-admin"
          options={{
            href: null,
            headerShown: false,
          }}
        /> */}
      </Tabs>

      <CompareBar bottomOffset={64 + insets.bottom + 8} />
    </View>
  );
}
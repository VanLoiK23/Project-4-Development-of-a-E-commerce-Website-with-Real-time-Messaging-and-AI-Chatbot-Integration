import React from "react";
import { ScrollView, Text, View } from "react-native";
import { CustomerFooter } from "@/components/layout";

export default function ProductsScreen() {
  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <View className="flex-1 items-center justify-center px-4 py-12">
        <Text className="text-2xl font-bold text-ink">Product</Text>
        <Text className="mt-2 text-sm text-ink-2 text-center">
          Danh sách điện thoại HVL Shop
        </Text>
      </View>

      <CustomerFooter />
    </ScrollView>
  );
}

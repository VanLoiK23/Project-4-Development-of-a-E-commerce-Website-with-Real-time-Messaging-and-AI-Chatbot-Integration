import React from "react";
import { ScrollView, Text, View } from "react-native";
import { CustomerFooter } from "@/components/layout";

export default function ChatScreen() {
  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <View className="flex-1 items-center justify-center px-4 py-12">
        <Text className="text-2xl font-bold text-ink">Chat AI</Text>
        <Text className="mt-2 text-sm text-ink-2 text-center">
          Trợ lý tư vấn chọn smartphone AI
        </Text>
      </View>

      <CustomerFooter />
    </ScrollView>
  );
}

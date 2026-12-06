import React from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { Stack } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AuthLayout() {
  return (
    <SafeAreaView className="flex-1 bg-brand" edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 bg-canvas"
      >
        <View className="flex-1 bg-canvas">
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: "#F3F4F6" },
              animation: "slide_from_right",
            }}
          >
            <Stack.Screen name="login" />
            <Stack.Screen name="register" />
            <Stack.Screen name="verify-otp" />
            <Stack.Screen name="forgot-password" />
            <Stack.Screen name="reset-password" />
            <Stack.Screen name="auth/callback" />
          </Stack>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

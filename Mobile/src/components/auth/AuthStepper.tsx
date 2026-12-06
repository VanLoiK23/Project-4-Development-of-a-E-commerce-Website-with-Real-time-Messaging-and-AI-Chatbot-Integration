import React from "react";
import { Text, View } from "react-native";
import { Check } from "lucide-react-native";

export interface AuthStepperProps {
  currentStep: 1 | 2;
  className?: string;
}

export function AuthStepper({
  currentStep,
  className = "",
}: AuthStepperProps) {
  return (
    <View
      className={`w-full mb-4 py-2.5 px-3 bg-surface-subtle rounded-md border border-line flex-row items-center justify-between ${className}`}
    >
      <View className="flex-row items-center gap-2 flex-1">
        <View
          className={`w-6 h-6 rounded-full items-center justify-center ${
            currentStep === 1
              ? "bg-brand"
              : "bg-surface border border-line"
          }`}
        >
          {currentStep > 1 ? (
            <Check size={14} color="#15803D" strokeWidth={2.5} />
          ) : (
            <Text className="text-xs font-semibold text-ink-inverse">1</Text>
          )}
        </View>
        <Text
          numberOfLines={1}
          className={`text-xs flex-1 ${
            currentStep === 1 ? "text-ink font-semibold" : "text-ink-2 font-medium"
          }`}
        >
          Bước 1/2 · Thông tin
        </Text>
      </View>

      <Text className="text-xs text-ink-3 mx-1.5">/</Text>

      <View className="flex-row items-center justify-end gap-2 flex-1">
        <View
          className={`w-6 h-6 rounded-full items-center justify-center ${
            currentStep === 2
              ? "bg-brand"
              : "bg-surface border border-line"
          }`}
        >
          <Text
            className={`text-xs font-semibold ${
              currentStep === 2 ? "text-ink-inverse" : "text-ink-3"
            }`}
          >
            2
          </Text>
        </View>
        <Text
          numberOfLines={1}
          className={`text-xs ${
            currentStep === 2 ? "text-ink font-semibold" : "text-ink-3 font-medium"
          }`}
        >
          Bước 2/2 · Xác thực
        </Text>
      </View>
    </View>
  );
}

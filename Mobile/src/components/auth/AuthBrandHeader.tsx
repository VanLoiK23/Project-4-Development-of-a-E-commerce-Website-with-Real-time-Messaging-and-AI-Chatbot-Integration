import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, Smartphone } from "lucide-react-native";

export interface AuthBrandHeaderProps {
  showBackHome?: boolean;
  onBackPress?: () => void;
  rightActionLabel?: string;
  onRightActionPress?: () => void;
}

export function AuthBrandHeader({
  showBackHome = true,
  onBackPress,
  rightActionLabel,
  onRightActionPress,
}: AuthBrandHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  return (
    <View className="w-full bg-brand px-4 py-3.5 flex-row items-center justify-between border-b border-brand-hover">
      <View className="flex-row items-center gap-2.5">
        {showBackHome ? (
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            className="w-9 h-9 rounded-md bg-brand-hover border border-white/10 items-center justify-center active:opacity-80"
          >
            <ArrowLeft size={18} color="#FFFFFF" strokeWidth={2} />
          </Pressable>
        ) : null}

        <View className="flex-row items-center gap-2">
          <View className="w-8 h-8 rounded-md bg-ink-inverse items-center justify-center">
            <Smartphone size={18} color="#1E1E24" strokeWidth={2} />
          </View>
          <View>
            <Text className="text-base font-bold text-ink-inverse leading-tight">
              Phone <Text className="font-extrabold text-ai-soft">Store</Text>
            </Text>
            <Text className="text-[11px] text-white/65 leading-tight">
              Smartphone &amp; AI ABSA
            </Text>
          </View>
        </View>
      </View>

      {rightActionLabel && onRightActionPress ? (
        <Pressable
          onPress={onRightActionPress}
          accessibilityRole="button"
          className="px-2.5 py-1.5 rounded-md active:bg-brand-hover"
        >
          <Text className="text-sm font-medium text-ink-inverse underline">
            {rightActionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

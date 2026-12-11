import React from "react";
import { ScrollView, Text, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { useAuth } from "@/context/AuthContext";

export interface AdminPlaceholderScreenProps {
  title: string;
  description: string;
  icon: LucideIcon;
  highlights: readonly string[];
  badgeLabel?: string;
}

export function AdminPlaceholderScreen({
  title,
  description,
  icon: IconComponent,
  highlights,
  badgeLabel = "Khu vực quản trị",
}: AdminPlaceholderScreenProps) {
  const { auth } = useAuth();

  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerStyle={{ flexGrow: 1, padding: 16, paddingBottom: 28 }}
    >
      <View className="gap-4">
        <View className="bg-surface rounded-2xl border border-line p-5 gap-4">
          <View className="flex-row items-start justify-between gap-3">
            <View className="w-12 h-12 rounded-xl bg-brand items-center justify-center shrink-0">
              <IconComponent size={24} color="#FFFFFF" strokeWidth={2} />
            </View>

            <View className="px-2.5 py-1 rounded-full bg-ai-soft">
              <Text className="text-[11px] font-semibold text-ai-ink">
                {badgeLabel}
              </Text>
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="text-2xl font-bold text-ink tracking-tight">
              {title}
            </Text>
            <Text className="text-sm text-ink-2 leading-5">{description}</Text>
          </View>
        </View>

        <View className="bg-surface rounded-2xl border border-line p-5 gap-3">
          <Text className="text-sm font-bold text-ink">
            Chức năng dự kiến phát triển
          </Text>

          <View className="gap-2.5">
            {highlights.map((item, index) => (
              <View key={item} className="flex-row items-start gap-2.5">
                <View className="w-5 h-5 rounded-full bg-surface-subtle items-center justify-center mt-0.5 shrink-0">
                  <Text className="text-[11px] font-bold text-ink">
                    {index + 1}
                  </Text>
                </View>
                <Text className="flex-1 text-sm text-ink-2 leading-5">
                  {item}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {auth.user ? (
          <View className="bg-surface rounded-2xl border border-line px-4 py-3 flex-row items-center justify-between gap-3">
            <View className="flex-1 min-w-0">
              <Text className="text-xs text-ink-3">Đang đăng nhập với</Text>
              <Text
                className="text-sm font-semibold text-ink mt-0.5"
                numberOfLines={1}
              >
                {auth.user.fullName || auth.user.username || auth.user.email}
              </Text>
            </View>

            <View className="px-2.5 py-1 rounded-full bg-surface-subtle shrink-0">
              <Text className="text-[11px] font-semibold text-ink-2 uppercase">
                {String(auth.user.role)}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

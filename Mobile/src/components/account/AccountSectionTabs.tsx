import React from "react";
import { Pressable, Text, View } from "react-native";
import { KeyRound, UserRound } from "lucide-react-native";

export type AccountSection = "profile" | "password";

interface AccountSectionTabsProps {
  activeSection: AccountSection;
  onChange: (section: AccountSection) => void;
}

const TABS: {
  id: AccountSection;
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
}[] = [
  {
    id: "profile",
    label: "Quản lý tài khoản",
    Icon: UserRound,
  },
  {
    id: "password",
    label: "Đổi mật khẩu",
    Icon: KeyRound,
  },
];

export function AccountSectionTabs({
  activeSection,
  onChange,
}: AccountSectionTabsProps) {
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row gap-1.5 rounded-xl border border-line bg-surface p-1.5"
    >
      {TABS.map(({ id, label, Icon }) => {
        const isActive = id === activeSection;
        return (
          <Pressable
            key={id}
            onPress={() => onChange(id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            className={`flex-1 min-h-[44px] flex-row items-center justify-center gap-2 rounded-lg px-3 py-2 ${
              isActive ? "bg-brand" : "bg-transparent active:bg-surface-subtle"
            }`}
          >
            <Icon
              size={17}
              color={isActive ? "#FFFFFF" : "#5A5D68"}
              strokeWidth={2}
            />
            <Text
              numberOfLines={1}
              className={`text-sm ${
                isActive
                  ? "font-semibold text-ink-inverse"
                  : "font-medium text-ink-2"
              }`}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

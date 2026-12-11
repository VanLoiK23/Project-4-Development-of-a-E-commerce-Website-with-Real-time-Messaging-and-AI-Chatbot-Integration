import React from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Check, X, type LucideIcon } from "lucide-react-native";
import { cn } from "@/lib/utils";

export interface PickerOptionItem {
  value: string;
  label: string;
  description?: string;
}

export interface AdminOrderPickerModalProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  selectedValue: string;
  options: PickerOptionItem[];
  onSelect: (value: string) => void;
  onClose: () => void;
}

export function AdminOrderPickerModal({
  visible,
  title,
  subtitle,
  icon: IconComponent,
  selectedValue,
  options,
  onSelect,
  onClose,
}: AdminOrderPickerModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/45">
        <Pressable
          className="flex-1"
          onPress={onClose}
          accessibilityLabel={`Đóng ${title}`}
        />

        <View className="max-h-[78%] rounded-t-3xl border-t border-line bg-surface px-5 pt-4 pb-8">
          <View className="self-center w-10 h-1 rounded-full bg-line mb-3" />

          <View className="flex-row items-center justify-between border-b border-line pb-3.5 mb-3">
            <View className="flex-row items-center gap-2.5 flex-1 pr-2">
              {IconComponent ? (
                <View className="w-9 h-9 rounded-xl bg-surface-subtle items-center justify-center shrink-0">
                  <IconComponent size={18} color="#1E1E24" strokeWidth={2} />
                </View>
              ) : null}
              <View className="flex-1">
                <Text className="text-base font-bold text-ink">{title}</Text>
                {subtitle ? (
                  <Text className="text-xs text-ink-2 mt-0.5">{subtitle}</Text>
                ) : null}
              </View>
            </View>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Đóng"
              className="w-8 h-8 rounded-full bg-surface-subtle border border-line items-center justify-center active:opacity-75"
            >
              <X size={16} color="#5A5D68" strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
          >
            {options.map((opt) => {
              const isSelected = opt.value === selectedValue;
              return (
                <Pressable
                  key={opt.value || "__all__"}
                  onPress={() => {
                    onSelect(opt.value);
                    onClose();
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  className={cn(
                    "flex-row items-center justify-between rounded-xl border px-4 py-3.5 active:opacity-85",
                    isSelected
                      ? "border-brand bg-brand/5"
                      : "border-line bg-canvas"
                  )}
                >
                  <View className="flex-1 pr-3">
                    <Text
                      className={cn(
                        "text-sm",
                        isSelected
                          ? "font-bold text-ink"
                          : "font-semibold text-ink"
                      )}
                    >
                      {opt.label}
                    </Text>
                    {opt.description ? (
                      <Text className="text-xs text-ink-2 mt-0.5">
                        {opt.description}
                      </Text>
                    ) : null}
                  </View>

                  <View
                    className={cn(
                      "w-6 h-6 rounded-full items-center justify-center border",
                      isSelected
                        ? "border-brand bg-brand"
                        : "border-line bg-surface"
                    )}
                  >
                    {isSelected ? (
                      <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

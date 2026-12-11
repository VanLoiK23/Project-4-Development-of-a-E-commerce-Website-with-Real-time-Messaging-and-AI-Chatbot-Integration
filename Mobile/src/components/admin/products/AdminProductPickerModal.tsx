import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Check, Search, X, type LucideIcon } from "lucide-react-native";
import { cn } from "@/lib/utils";

export interface ProductPickerOptionItem {
  value: string;
  label: string;
  description?: string;
}

export interface AdminProductPickerModalProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  selectedValue: string;
  options: ProductPickerOptionItem[];
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
  useNativeModal?: boolean;
  onSelect: (value: string) => void;
  onClose: () => void;
}

export function AdminProductPickerModal({
  visible,
  title,
  subtitle,
  icon: IconComponent,
  selectedValue,
  options,
  searchable = false,
  searchPlaceholder = "Tìm kiếm...",
  emptyText = "Không có lựa chọn phù hợp.",
  useNativeModal = true,
  onSelect,
  onClose,
}: AdminProductPickerModalProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!visible) {
      setQuery("");
    }
  }, [visible]);

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(trimmed) ||
        (opt.description && opt.description.toLowerCase().includes(trimmed))
    );
  }, [options, query]);

  if (!visible && !useNativeModal) {
    return null;
  }

  const content = (
    <View className="flex-1 justify-end bg-black/45">
      <Pressable
        className="flex-1"
        onPress={onClose}
        accessibilityLabel={`Đóng ${title}`}
      />

      <View className="max-h-[82%] rounded-t-3xl border-t border-line bg-surface px-5 pt-4 pb-8">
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

        {searchable ? (
          <View className="relative justify-center mb-3">
            <View className="absolute left-3 z-10">
              <Search size={15} color="#6B6E78" strokeWidth={2} />
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={searchPlaceholder}
              placeholderTextColor="#8E9099"
              autoCorrect={false}
              className="h-10 rounded-xl border border-line bg-canvas pl-9 pr-9 text-sm text-ink"
            />
            {query ? (
              <Pressable
                onPress={() => setQuery("")}
                accessibilityRole="button"
                accessibilityLabel="Xóa từ khóa"
                className="absolute right-2 p-1 rounded-full active:bg-surface-subtle"
              >
                <X size={14} color="#6B6E78" strokeWidth={2} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
        >
          {filteredOptions.length === 0 ? (
            <View className="py-8 items-center justify-center rounded-xl border border-line bg-canvas px-4">
              <Text className="text-xs text-ink-2 text-center">
                {emptyText}
              </Text>
            </View>
          ) : (
            filteredOptions.map((opt) => {
              const isSelected = opt.value === selectedValue;
              return (
                <Pressable
                  key={opt.value}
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
                      "w-6 h-6 rounded-full items-center justify-center border shrink-0",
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
            })
          )}
        </ScrollView>
      </View>
    </View>
  );

  if (!useNativeModal) {
    return (
      <View className="absolute inset-0 z-50">
        {content}
      </View>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      {content}
    </Modal>
  );
}

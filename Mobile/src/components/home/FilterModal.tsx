import React from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Check, RotateCcw, X } from "lucide-react-native";
import {
  FILTER_OPTIONS,
  FeatureKey,
  FilterOptions,
} from "@/constants/filters";

export interface ActiveFilters {
  collections?: string[];
  brands: string[];
  pricePresetId: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  os: string[];
  ramGb: number[];
  storageGb: number[];
  resolutions: string[];
  refreshRates: number[];
  charging: string[];
  features: FeatureKey[];
  quickTags: string[];
}

export const COLLECTION_FILTER_OPTIONS = [
  { key: "flagship", label: "Flagship cao cấp" },
  { key: "upperMid", label: "Cận cao cấp" },
  { key: "mid", label: "Tầm trung thực dụng" },
  { key: "gaming", label: "Gaming chuyên sâu" },
] as const;

export interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  options?: FilterOptions;
  activeFilters: ActiveFilters;
  onChange: (filters: ActiveFilters) => void;
  onReset: () => void;
  matchingCount: number;
  showCollection?: boolean;
}

export function FilterModal({
  isOpen,
  onClose,
  options = FILTER_OPTIONS,
  activeFilters,
  onChange,
  onReset,
  matchingCount,
  showCollection = false,
}: FilterModalProps) {
  const toggleStringItem = (
    key: "brands" | "os" | "resolutions" | "charging" | "quickTags",
    value: string
  ) => {
    const list = activeFilters[key] || [];
    const updated = list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];
    onChange({ ...activeFilters, [key]: updated });
  };

  const toggleNumberItem = (
    key: "ramGb" | "storageGb" | "refreshRates",
    value: number
  ) => {
    const list = activeFilters[key] || [];
    const updated = list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];
    onChange({ ...activeFilters, [key]: updated });
  };

  const toggleFeature = (value: FeatureKey) => {
    const list = activeFilters.features || [];
    const updated = list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];
    onChange({ ...activeFilters, features: updated });
  };

  const handlePresetSelect = (preset: {
    id: string;
    min: number;
    max: number;
  }) => {
    if (activeFilters.pricePresetId === preset.id) {
      onChange({
        ...activeFilters,
        pricePresetId: null,
        minPrice: null,
        maxPrice: null,
      });
    } else {
      onChange({
        ...activeFilters,
        pricePresetId: preset.id,
        minPrice: preset.min,
        maxPrice: preset.max,
      });
    }
  };

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 bg-black/40 justify-end"
      >
        <Pressable className="flex-1" onPress={onClose} />

        <SafeAreaView
          edges={["bottom"]}
          className="bg-surface rounded-t-3xl border-t border-line max-h-[88%]"
        >
          {/* Header */}
          <View className="flex-row items-center justify-between px-4 py-3.5 border-b border-line">
            <View className="flex-1 pr-3">
              <Text className="text-base font-bold text-ink">
                Tất cả bộ lọc
              </Text>
              <Text className="text-xs text-ink-3 mt-0.5">
                Tùy chọn đa tiêu chí theo thông số chuẩn
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Đóng bảng bộ lọc"
              className="w-9 h-9 rounded-full bg-surface-subtle border border-line items-center justify-center active:opacity-80"
            >
              <X size={18} color="#5A5D68" />
            </Pressable>
          </View>

          {/* Body */}
          <ScrollView
            className="px-4 py-4"
            contentContainerStyle={{ paddingBottom: 24, gap: 20 }}
            showsVerticalScrollIndicator={false}
          >
            {showCollection ? (
              <View className="gap-2.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-semibold text-ink">
                    Bộ sưu tập
                  </Text>
                  {activeFilters.collections &&
                  activeFilters.collections.length > 0 ? (
                    <Text className="text-xs font-medium text-brand">
                      Đã chọn {activeFilters.collections.length}
                    </Text>
                  ) : null}
                </View>
                <View className="flex-row flex-wrap gap-2">
                  {COLLECTION_FILTER_OPTIONS.map((col) => {
                    const currentCols = activeFilters.collections || [];
                    const active =
                      currentCols.includes(col.key) ||
                      currentCols.includes(col.label);
                    return (
                      <Pressable
                        key={col.key}
                        onPress={() => {
                          const updated = active
                            ? currentCols.filter(
                                (k) => k !== col.key && k !== col.label
                              )
                            : [...currentCols, col.key];
                          onChange({ ...activeFilters, collections: updated });
                        }}
                        className={`flex-row items-center gap-1.5 px-3 py-2 rounded-lg border ${
                          active
                            ? "bg-brand border-brand"
                            : "bg-surface border-line"
                        }`}
                      >
                        {active ? <Check size={12} color="#FFFFFF" /> : null}
                        <Text
                          className={`text-xs ${
                            active
                              ? "text-ink-inverse font-semibold"
                              : "text-ink-2 font-medium"
                          }`}
                        >
                          {col.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {/* Thương hiệu */}
            <View
              className={`gap-2.5 ${showCollection ? "pt-3 border-t border-line/60" : ""}`}
            >
              <Text className="text-sm font-semibold text-ink">
                Thương hiệu
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {options.brands.map((brand) => {
                  const active = activeFilters.brands.includes(brand);
                  return (
                    <Pressable
                      key={brand}
                      onPress={() => toggleStringItem("brands", brand)}
                      className={`flex-row items-center gap-1 px-3 py-2 rounded-lg border ${
                        active
                          ? "bg-brand border-brand"
                          : "bg-surface border-line"
                      }`}
                    >
                      {active ? <Check size={12} color="#FFFFFF" /> : null}
                      <Text
                        className={`text-xs ${
                          active
                            ? "text-ink-inverse font-semibold"
                            : "text-ink-2 font-medium"
                        }`}
                      >
                        {brand}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Khoảng giá */}
            <View className="gap-2.5 pt-3 border-t border-line/60">
              <Text className="text-sm font-semibold text-ink">Khoảng giá</Text>
              <View className="flex-row flex-wrap gap-2">
                {options.pricePresets.map((preset) => {
                  const active = activeFilters.pricePresetId === preset.id;
                  return (
                    <Pressable
                      key={preset.id}
                      onPress={() => handlePresetSelect(preset)}
                      className={`px-3 py-2 rounded-lg border ${
                        active
                          ? "bg-brand border-brand"
                          : "bg-surface border-line"
                      }`}
                    >
                      <Text
                        className={`text-xs ${
                          active
                            ? "text-ink-inverse font-semibold"
                            : "text-ink-2 font-medium"
                        }`}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View className="pt-1 gap-1.5">
                <Text className="text-xs text-ink-3">
                  Hoặc chọn mức giá phù hợp với bạn:
                </Text>
                <View className="flex-row items-center gap-2">
                  <TextInput
                    keyboardType="numeric"
                    placeholder="Từ (đ)"
                    placeholderTextColor="#8E9099"
                    value={
                      activeFilters.minPrice !== null
                        ? String(activeFilters.minPrice)
                        : ""
                    }
                    onChangeText={(text) => {
                      const cleaned = text.replace(/[^0-9]/g, "");
                      onChange({
                        ...activeFilters,
                        pricePresetId: null,
                        minPrice: cleaned.length > 0 ? Number(cleaned) : null,
                      });
                    }}
                    className="flex-1 h-10 px-3 rounded-lg border border-line bg-surface text-xs text-ink"
                  />
                  <Text className="text-xs text-ink-3">-</Text>
                  <TextInput
                    keyboardType="numeric"
                    placeholder="Đến (đ)"
                    placeholderTextColor="#8E9099"
                    value={
                      activeFilters.maxPrice !== null
                        ? String(activeFilters.maxPrice)
                        : ""
                    }
                    onChangeText={(text) => {
                      const cleaned = text.replace(/[^0-9]/g, "");
                      onChange({
                        ...activeFilters,
                        pricePresetId: null,
                        maxPrice: cleaned.length > 0 ? Number(cleaned) : null,
                      });
                    }}
                    className="flex-1 h-10 px-3 rounded-lg border border-line bg-surface text-xs text-ink"
                  />
                </View>
              </View>
            </View>

            {/* Hệ điều hành */}
            <View className="gap-2.5 pt-3 border-t border-line/60">
              <Text className="text-sm font-semibold text-ink">
                Hệ điều hành
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {options.osOptions.map((opt) => {
                  const active = activeFilters.os.includes(opt.value);
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => toggleStringItem("os", opt.value)}
                      className={`flex-row items-center gap-1 px-3 py-1.5 rounded-lg border ${
                        active
                          ? "bg-brand border-brand"
                          : "bg-surface border-line"
                      }`}
                    >
                      {active ? <Check size={12} color="#FFFFFF" /> : null}
                      <Text
                        className={`text-xs ${
                          active
                            ? "text-ink-inverse font-semibold"
                            : "text-ink-2 font-medium"
                        }`}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* RAM */}
            <View className="gap-2.5 pt-3 border-t border-line/60">
              <Text className="text-sm font-semibold text-ink">Bộ nhớ RAM</Text>
              <View className="flex-row flex-wrap gap-2">
                {options.ramOptions.map((opt) => {
                  const active = activeFilters.ramGb.includes(opt.value);
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => toggleNumberItem("ramGb", opt.value)}
                      className={`px-3 py-1.5 rounded-lg border ${
                        active
                          ? "bg-brand border-brand"
                          : "bg-surface border-line"
                      }`}
                    >
                      <Text
                        className={`text-xs ${
                          active
                            ? "text-ink-inverse font-semibold"
                            : "text-ink-2 font-medium"
                        }`}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Dung lượng lưu trữ */}
            <View className="gap-2.5 pt-3 border-t border-line/60">
              <Text className="text-sm font-semibold text-ink">
                Dung lượng lưu trữ
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {options.storageOptions.map((opt) => {
                  const active = activeFilters.storageGb.includes(opt.value);
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => toggleNumberItem("storageGb", opt.value)}
                      className={`px-3 py-1.5 rounded-lg border ${
                        active
                          ? "bg-brand border-brand"
                          : "bg-surface border-line"
                      }`}
                    >
                      <Text
                        className={`text-xs ${
                          active
                            ? "text-ink-inverse font-semibold"
                            : "text-ink-2 font-medium"
                        }`}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Độ phân giải */}
            <View className="gap-2.5 pt-3 border-t border-line/60">
              <Text className="text-sm font-semibold text-ink">
                Độ phân giải màn hình
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {options.resolutions.map((opt) => {
                  const active = activeFilters.resolutions.includes(
                    String(opt.value)
                  );
                  return (
                    <Pressable
                      key={String(opt.value)}
                      onPress={() =>
                        toggleStringItem("resolutions", String(opt.value))
                      }
                      className={`px-3 py-1.5 rounded-lg border ${
                        active
                          ? "bg-brand border-brand"
                          : "bg-surface border-line"
                      }`}
                    >
                      <Text
                        className={`text-xs ${
                          active
                            ? "text-ink-inverse font-semibold"
                            : "text-ink-2 font-medium"
                        }`}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Tần số quét */}
            <View className="gap-2.5 pt-3 border-t border-line/60">
              <Text className="text-sm font-semibold text-ink">
                Tần số quét màn hình
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {options.refreshRates.map((opt) => {
                  const active = activeFilters.refreshRates.includes(opt.value);
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => toggleNumberItem("refreshRates", opt.value)}
                      className={`px-3 py-1.5 rounded-lg border ${
                        active
                          ? "bg-brand border-brand"
                          : "bg-surface border-line"
                      }`}
                    >
                      <Text
                        className={`text-xs ${
                          active
                            ? "text-ink-inverse font-semibold"
                            : "text-ink-2 font-medium"
                        }`}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Công nghệ Pin & Sạc */}
            <View className="gap-2.5 pt-3 border-t border-line/60">
              <Text className="text-sm font-semibold text-ink">
                Công nghệ Pin &amp; Sạc
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {options.chargingOptions.map((opt) => {
                  const active = activeFilters.charging.includes(
                    String(opt.value)
                  );
                  return (
                    <Pressable
                      key={String(opt.value)}
                      onPress={() =>
                        toggleStringItem("charging", String(opt.value))
                      }
                      className={`px-3 py-1.5 rounded-lg border ${
                        active
                          ? "bg-brand border-brand"
                          : "bg-surface border-line"
                      }`}
                    >
                      <Text
                        className={`text-xs ${
                          active
                            ? "text-ink-inverse font-semibold"
                            : "text-ink-2 font-medium"
                        }`}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Tính năng & Tiện ích */}
            <View className="gap-2.5 pt-3 border-t border-line/60">
              <Text className="text-sm font-semibold text-ink">
                Tính năng &amp; Tiện ích
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {options.featureToggles.map((opt) => {
                  const active = activeFilters.features.includes(opt.value);
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => toggleFeature(opt.value)}
                      className={`flex-row items-center gap-1 px-3 py-2 rounded-lg border ${
                        active
                          ? "bg-brand border-brand"
                          : "bg-surface border-line"
                      }`}
                    >
                      {active ? <Check size={12} color="#FFFFFF" /> : null}
                      <Text
                        className={`text-xs ${
                          active
                            ? "text-ink-inverse font-semibold"
                            : "text-ink-2 font-medium"
                        }`}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Nhu cầu nổi bật */}
            <View className="gap-2.5 pt-3 border-t border-line/60">
              <Text className="text-sm font-semibold text-ink">
                Nhu cầu nổi bật
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {options.quickTags.map((opt) => {
                  const active = activeFilters.quickTags.includes(
                    String(opt.value)
                  );
                  return (
                    <Pressable
                      key={String(opt.value)}
                      onPress={() =>
                        toggleStringItem("quickTags", String(opt.value))
                      }
                      className={`flex-row items-center gap-1 px-3 py-1.5 rounded-lg border ${
                        active
                          ? "bg-brand border-brand"
                          : "bg-surface border-line"
                      }`}
                    >
                      {active ? <Check size={12} color="#FFFFFF" /> : null}
                      <Text
                        className={`text-xs ${
                          active
                            ? "text-ink-inverse font-semibold"
                            : "text-ink-2 font-medium"
                        }`}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          {/* Footer */}
          <View className="px-4 py-3.5 border-t border-line bg-surface-subtle/50 flex-row items-center gap-3">
            <Pressable
              onPress={onReset}
              accessibilityRole="button"
              className="flex-row items-center gap-1.5 px-3 py-2.5 rounded-xl active:bg-surface-subtle"
            >
              <RotateCcw size={14} color="#5A5D68" />
              <Text className="text-xs font-semibold text-ink-2">Bỏ chọn</Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              className="flex-1 h-11 rounded-xl bg-brand items-center justify-center active:bg-brand-hover"
            >
              <Text className="text-xs font-bold text-ink-inverse">
                Xem {matchingCount} kết quả
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

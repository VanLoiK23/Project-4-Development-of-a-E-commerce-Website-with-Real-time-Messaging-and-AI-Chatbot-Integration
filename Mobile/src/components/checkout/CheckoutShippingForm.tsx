import React, { ComponentRef, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AlertCircle,
  Check,
  ChevronDown,
  MapPin,
  Search,
  UserCheck,
  X,
} from "lucide-react-native";
import { VIETNAM_CITIES } from "@/lib/checkout-storage";
import type { CheckoutFormErrors, CheckoutFormValues } from "@/types/checkout";

export interface CheckoutShippingFormProps {
  values: CheckoutFormValues;
  errors: CheckoutFormErrors;
  isPrefilled: boolean;
  disabled?: boolean;
  onChange: (field: keyof CheckoutFormValues, value: string) => void;
  onFieldLayout?: (field: keyof CheckoutFormValues, y: number) => void;
}

interface FieldWrapperProps {
  label: string;
  required?: boolean;
  error?: string;
  onLayoutY?: (y: number) => void;
  children: React.ReactNode;
}

function FieldWrapper({
  label,
  required,
  error,
  onLayoutY,
  children,
}: FieldWrapperProps) {
  return (
    <View
      className="gap-1.5"
      onLayout={
        onLayoutY
          ? (e) => {
              onLayoutY(e.nativeEvent.layout.y);
            }
          : undefined
      }
    >
      <Text className="text-sm font-medium text-ink">
        {label}
        {required ? <Text className="text-checkout-error"> *</Text> : null}
      </Text>
      {children}
      {error ? (
        <View className="flex-row items-start gap-1.5 mt-0.5">
          <View className="mt-0.5">
            <AlertCircle size={13} color="#DC2626" strokeWidth={2} />
          </View>
          <Text className="flex-1 text-xs text-checkout-error leading-4">
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function CheckoutShippingForm({
  values,
  errors,
  isPrefilled,
  disabled = false,
  onChange,
  onFieldLayout,
}: CheckoutShippingFormProps) {
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState("");
  const [focusedField, setFocusedField] = useState<
    keyof CheckoutFormValues | null
  >(null);

  const firstNameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const lastNameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const districtRef = useRef<ComponentRef<typeof TextInput>>(null);
  const streetRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const phoneRef = useRef<ComponentRef<typeof TextInput>>(null);
  const noteRef = useRef<ComponentRef<typeof TextInput>>(null);

  const cityOptions = useMemo(() => {
    const trimmedCurrent = values.city.trim();
    const base =
      trimmedCurrent && !VIETNAM_CITIES.includes(trimmedCurrent)
        ? [trimmedCurrent, ...VIETNAM_CITIES]
        : VIETNAM_CITIES;

    const q = cityQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((c) => c.toLowerCase().includes(q));
  }, [values.city, cityQuery]);

  const inputClass = (field: keyof CheckoutFormValues, hasError?: boolean) =>
    `w-full min-h-[46px] rounded-lg border px-3.5 py-2.5 text-sm text-ink ${
      hasError
        ? "border-checkout-error"
        : focusedField === field
          ? "border-tech"
          : "border-line"
    } ${disabled ? "bg-surface-subtle opacity-60" : "bg-surface"}`;

  const handleSelectCity = (city: string) => {
    onChange("city", city);
    setCityModalOpen(false);
    setCityQuery("");
  };

  return (
    <View className="rounded-2xl border border-line bg-surface p-4 gap-4">
      {/* Section Header */}
      <View className="flex-row flex-wrap items-center justify-between gap-2 border-b border-line pb-3.5">
        <View className="flex-row items-center gap-2.5">
          <View className="w-8 h-8 rounded-lg bg-tech-soft items-center justify-center">
            <MapPin size={17} color="#0284C7" strokeWidth={2} />
          </View>
          <Text className="text-base font-bold tracking-wide text-ink uppercase">
            Chi tiết thanh toán
          </Text>
        </View>

        {isPrefilled ? (
          <View className="flex-row items-center gap-1 rounded-full bg-checkout-success-soft px-2.5 py-1">
            <UserCheck size={12} color="#059669" strokeWidth={2.2} />
            <Text className="text-[11px] font-semibold text-checkout-success">
              Đã điền sẵn từ lần đặt gần nhất
            </Text>
          </View>
        ) : null}
      </View>

      {/* Thành phố (*) */}
      <FieldWrapper
        label="Thành phố"
        required
        error={errors.city}
        onLayoutY={
          onFieldLayout ? (y) => onFieldLayout("city", y) : undefined
        }
      >
        <Pressable
          disabled={disabled}
          onPress={() => setCityModalOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Chọn Tỉnh hoặc Thành phố"
          className={`w-full min-h-[46px] rounded-lg border px-3.5 py-2.5 flex-row items-center justify-between ${
            errors.city ? "border-checkout-error" : "border-line"
          } ${disabled ? "bg-surface-subtle opacity-60" : "bg-surface active:bg-surface-subtle"}`}
        >
          <Text
            className={`text-sm flex-1 ${
              values.city ? "text-ink font-medium" : "text-ink-3"
            }`}
            numberOfLines={1}
          >
            {values.city || "-- Chọn Tỉnh / Thành phố --"}
          </Text>
          <ChevronDown size={18} color="#6B6E78" />
        </Pressable>
      </FieldWrapper>

      {/* Tên người nhận (*) & Họ (*) */}
      <View className="flex-row gap-3">
        <View className="flex-1">
          <FieldWrapper
            label="Tên người nhận"
            required
            error={errors.firstName}
            onLayoutY={
              onFieldLayout ? (y) => onFieldLayout("firstName", y) : undefined
            }
          >
            <TextInput
              ref={firstNameRef}
              value={values.firstName}
              editable={!disabled}
              placeholder="Ví dụ: An"
              placeholderTextColor="#6B6E78"
              autoComplete="given-name"
              returnKeyType="next"
              onFocus={() => setFocusedField("firstName")}
              onBlur={() => setFocusedField(null)}
              onSubmitEditing={() => lastNameRef.current?.focus()}
              onChangeText={(text) => onChange("firstName", text)}
              className={inputClass("firstName", Boolean(errors.firstName))}
            />
          </FieldWrapper>
        </View>

        <View className="flex-1">
          <FieldWrapper
            label="Họ"
            required
            error={errors.lastName}
            onLayoutY={
              onFieldLayout ? (y) => onFieldLayout("lastName", y) : undefined
            }
          >
            <TextInput
              ref={lastNameRef}
              value={values.lastName}
              editable={!disabled}
              placeholder="Ví dụ: Nguyễn Văn"
              placeholderTextColor="#6B6E78"
              autoComplete="family-name"
              returnKeyType="next"
              onFocus={() => setFocusedField("lastName")}
              onBlur={() => setFocusedField(null)}
              onSubmitEditing={() => districtRef.current?.focus()}
              onChangeText={(text) => onChange("lastName", text)}
              className={inputClass("lastName", Boolean(errors.lastName))}
            />
          </FieldWrapper>
        </View>
      </View>

      {/* Quận, huyện (*) */}
      <FieldWrapper
        label="Quận, huyện"
        required
        error={errors.district}
        onLayoutY={
          onFieldLayout ? (y) => onFieldLayout("district", y) : undefined
        }
      >
        <TextInput
          ref={districtRef}
          value={values.district}
          editable={!disabled}
          placeholder="Ví dụ: Quận Hải Châu"
          placeholderTextColor="#6B6E78"
          returnKeyType="next"
          onFocus={() => setFocusedField("district")}
          onBlur={() => setFocusedField(null)}
          onSubmitEditing={() => streetRef.current?.focus()}
          onChangeText={(text) => onChange("district", text)}
          className={inputClass("district", Boolean(errors.district))}
        />
      </FieldWrapper>

      {/* Địa chỉ (*) */}
      <FieldWrapper
        label="Địa chỉ"
        required
        error={errors.streetName}
        onLayoutY={
          onFieldLayout ? (y) => onFieldLayout("streetName", y) : undefined
        }
      >
        <TextInput
          ref={streetRef}
          value={values.streetName}
          editable={!disabled}
          placeholder="Số nhà, tên đường, phường/xã..."
          placeholderTextColor="#6B6E78"
          autoComplete="street-address"
          returnKeyType="next"
          onFocus={() => setFocusedField("streetName")}
          onBlur={() => setFocusedField(null)}
          onSubmitEditing={() => emailRef.current?.focus()}
          onChangeText={(text) => onChange("streetName", text)}
          className={inputClass("streetName", Boolean(errors.streetName))}
        />
      </FieldWrapper>

      {/* Email (*) */}
      <FieldWrapper
        label="Email"
        required
        error={errors.email}
        onLayoutY={
          onFieldLayout ? (y) => onFieldLayout("email", y) : undefined
        }
      >
        <TextInput
          ref={emailRef}
          value={values.email}
          editable={!disabled}
          placeholder="name@example.com"
          placeholderTextColor="#6B6E78"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          returnKeyType="next"
          onFocus={() => setFocusedField("email")}
          onBlur={() => setFocusedField(null)}
          onSubmitEditing={() => phoneRef.current?.focus()}
          onChangeText={(text) => onChange("email", text)}
          className={inputClass("email", Boolean(errors.email))}
        />
      </FieldWrapper>

      {/* Số điện thoại nhận hàng (*) */}
      <FieldWrapper
        label="Số điện thoại nhận hàng"
        required
        error={errors.phone}
        onLayoutY={
          onFieldLayout ? (y) => onFieldLayout("phone", y) : undefined
        }
      >
        <TextInput
          ref={phoneRef}
          value={values.phone}
          editable={!disabled}
          placeholder="0912345678"
          placeholderTextColor="#6B6E78"
          keyboardType="phone-pad"
          autoComplete="tel"
          returnKeyType="next"
          onFocus={() => setFocusedField("phone")}
          onBlur={() => setFocusedField(null)}
          onSubmitEditing={() => noteRef.current?.focus()}
          onChangeText={(text) => onChange("phone", text)}
          className={inputClass("phone", Boolean(errors.phone))}
        />
      </FieldWrapper>

      {/* Ghi chú đơn hàng */}
      <FieldWrapper
        label="Ghi chú đơn hàng"
        onLayoutY={
          onFieldLayout ? (y) => onFieldLayout("note", y) : undefined
        }
      >
        <TextInput
          ref={noteRef}
          value={values.note}
          editable={!disabled}
          placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
          placeholderTextColor="#6B6E78"
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          onFocus={() => setFocusedField("note")}
          onBlur={() => setFocusedField(null)}
          onChangeText={(text) => onChange("note", text)}
          className={`${inputClass("note", false)} min-h-[88px] py-2.5`}
        />
      </FieldWrapper>

      {/* City Picker Modal */}
      <Modal
        visible={cityModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setCityModalOpen(false)}
      >
        <View className="flex-1 justify-end bg-ink/50">
          <SafeAreaView
            edges={["bottom"]}
            className="bg-surface rounded-t-3xl max-h-[80%] border-t border-line overflow-hidden"
          >
            <View className="flex-row items-center justify-between px-4 py-3.5 border-b border-line">
              <Text className="text-base font-bold text-ink">
                Chọn Tỉnh / Thành phố
              </Text>
              <Pressable
                onPress={() => setCityModalOpen(false)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Đóng danh sách thành phố"
                className="w-8 h-8 rounded-full bg-surface-subtle items-center justify-center"
              >
                <X size={16} color="#1E1E24" />
              </Pressable>
            </View>

            <View className="px-4 py-3 border-b border-line">
              <View className="flex-row items-center gap-2 rounded-lg border border-line bg-canvas px-3 h-11">
                <Search size={16} color="#6B6E78" />
                <TextInput
                  value={cityQuery}
                  onChangeText={setCityQuery}
                  placeholder="Tìm hoặc nhập tên Tỉnh / Thành phố..."
                  placeholderTextColor="#6B6E78"
                  className="flex-1 text-sm text-ink"
                  autoCorrect={false}
                />
                {cityQuery.length > 0 ? (
                  <Pressable onPress={() => setCityQuery("")} hitSlop={6}>
                    <X size={14} color="#6B6E78" />
                  </Pressable>
                ) : null}
              </View>
            </View>

            <FlatList
              data={cityOptions}
              keyExtractor={(item) => item}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 16 }}
              ListHeaderComponent={
                cityQuery.trim().length > 0 &&
                !cityOptions.some(
                  (c) => c.toLowerCase() === cityQuery.trim().toLowerCase()
                ) ? (
                  <Pressable
                    onPress={() => handleSelectCity(cityQuery.trim())}
                    className="mx-4 mt-2.5 mb-1 px-3.5 py-3 rounded-xl border border-tech bg-tech-soft flex-row items-center justify-between"
                  >
                    <Text className="text-sm font-semibold text-tech">
                      Dùng &ldquo;{cityQuery.trim()}&rdquo;
                    </Text>
                    <Check size={16} color="#0284C7" />
                  </Pressable>
                ) : undefined
              }
              renderItem={({ item }) => {
                const isSelected = values.city === item;
                return (
                  <Pressable
                    onPress={() => handleSelectCity(item)}
                    className={`px-4 py-3.5 border-b border-line/60 flex-row items-center justify-between ${
                      isSelected ? "bg-tech-soft/60" : "active:bg-surface-subtle"
                    }`}
                  >
                    <Text
                      className={`text-sm ${
                        isSelected
                          ? "font-bold text-tech"
                          : "font-medium text-ink"
                      }`}
                    >
                      {item}
                    </Text>
                    {isSelected ? (
                      <Check size={16} color="#0284C7" strokeWidth={2.5} />
                    ) : null}
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                cityQuery.trim().length === 0 ? (
                  <View className="py-8 items-center">
                    <Text className="text-sm text-ink-3">
                      Không có dữ liệu thành phố
                    </Text>
                  </View>
                ) : undefined
              }
            />
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

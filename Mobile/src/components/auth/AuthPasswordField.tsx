import React, { ComponentRef, forwardRef, useState } from "react";
import { Pressable, Text, TextInput, TextInputProps, View } from "react-native";
import { AlertCircle, Eye, EyeOff } from "lucide-react-native";

export interface AuthPasswordFieldProps
  extends Omit<TextInputProps, "secureTextEntry"> {
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  disabled?: boolean;
  containerClassName?: string;
}

export type AuthPasswordFieldRef = ComponentRef<typeof TextInput>;

export const AuthPasswordField = forwardRef<
  AuthPasswordFieldRef,
  AuthPasswordFieldProps
>(
  function AuthPasswordField(
    {
      label,
      hint,
      error,
      required = false,
      disabled = false,
      containerClassName = "",
      className = "",
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) {
    const [showPassword, setShowPassword] = useState(false);
    const [isFocused, setIsFocused] = useState(false);

    const borderClass = error
      ? "border-danger"
      : isFocused
        ? "border-brand"
        : "border-line";

    return (
      <View className={`w-full gap-1.5 ${containerClassName}`}>
        <View className="flex-row items-center">
          <Text className="text-sm font-medium text-ink">
            {label}
            {required ? <Text className="text-danger"> *</Text> : null}
          </Text>
        </View>

        <View
          className={`w-full min-h-[46px] flex-row items-center rounded-md border ${borderClass} ${
            disabled ? "bg-surface-subtle opacity-60" : "bg-surface"
          }`}
        >
          <TextInput
            ref={ref}
            editable={!disabled}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            placeholderTextColor="#6B6E78"
            onFocus={(e) => {
              setIsFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              onBlur?.(e);
            }}
            className={`flex-1 min-h-[44px] pl-3.5 pr-2 py-2.5 text-base text-ink ${className}`}
            {...props}
          />
          <Pressable
            onPress={() => setShowPassword((prev) => !prev)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            accessibilityState={{ checked: showPassword }}
            className="min-w-[44px] min-h-[44px] items-center justify-center rounded-r-md active:bg-surface-subtle"
          >
            {showPassword ? (
              <EyeOff size={18} color="#5A5D68" strokeWidth={2} />
            ) : (
              <Eye size={18} color="#5A5D68" strokeWidth={2} />
            )}
          </Pressable>
        </View>

        {error ? (
          <View className="flex-row items-start gap-1.5 mt-0.5">
            <View className="mt-0.5">
              <AlertCircle size={14} color="#B91C1C" strokeWidth={2} />
            </View>
            <Text className="flex-1 text-xs text-danger leading-4">{error}</Text>
          </View>
        ) : hint ? (
          <Text className="text-xs text-ink-3 leading-4 mt-0.5">{hint}</Text>
        ) : null}
      </View>
    );
  }
);

import React, { ComponentRef, forwardRef, useState } from "react";
import { Text, TextInput, TextInputProps, View } from "react-native";
import { AlertCircle } from "lucide-react-native";

export interface AuthTextFieldProps extends TextInputProps {
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  containerClassName?: string;
}

export type AuthTextFieldRef = ComponentRef<typeof TextInput>;

export const AuthTextField = forwardRef<AuthTextFieldRef, AuthTextFieldProps>(
  function AuthTextField(
    {
      label,
      hint,
      error,
      required = false,
      disabled = false,
      readOnly = false,
      containerClassName = "",
      className = "",
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) {
    const [isFocused, setIsFocused] = useState(false);
    const isEditable = !disabled && !readOnly;

    const borderClass = error
      ? "border-danger"
      : isFocused && isEditable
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

        <TextInput
          ref={ref}
          editable={isEditable}
          placeholderTextColor="#6B6E78"
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          className={`w-full min-h-[46px] px-3.5 py-2.5 text-base text-ink rounded-md border ${borderClass} ${
            disabled ? "bg-surface-subtle opacity-60" : "bg-surface"
          } ${className}`}
          {...props}
        />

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

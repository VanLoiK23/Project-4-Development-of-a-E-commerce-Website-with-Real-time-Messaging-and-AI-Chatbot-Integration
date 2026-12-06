import React, {
  ComponentRef,
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Pressable, Text, TextInput, View } from "react-native";

export interface OtpInputHandle {
  focus: () => void;
}

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  error?: boolean;
}

export const OtpInput = forwardRef<OtpInputHandle, OtpInputProps>(
  function OtpInput(
    { value = "", onChange, onComplete, disabled = false, error = false },
    ref
  ) {
    const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
    const [isFocused, setIsFocused] = useState(false);

    useImperativeHandle(ref, () => ({
      focus: () => {
        inputRef.current?.focus();
      },
    }));

    const handleChangeText = (raw: string) => {
      const cleaned = raw.replace(/\D/g, "").slice(0, 6);
      onChange(cleaned);
      if (cleaned.length === 6 && onComplete) {
        onComplete(cleaned);
      }
    };

    const digits = Array.from({ length: 6 }, (_, idx) => value[idx] ?? "");
    const activeIndex = Math.min(value.length, 5);

    return (
      <View className="w-full">
        <Pressable
          onPress={() => {
            if (!disabled) inputRef.current?.focus();
          }}
          accessibilityRole="button"
          accessibilityLabel="Nhập mã xác thực 6 chữ số"
          className="relative flex-row items-center justify-between gap-2 w-full"
        >
          {digits.map((digit, index) => {
            const isSlotActive = isFocused && index === activeIndex;
            const borderClass = error
              ? "border-danger"
              : isSlotActive
                ? "border-brand border-2"
                : digit
                  ? "border-ink-2"
                  : "border-line";

            return (
              <View
                key={index}
                className={`flex-1 h-14 rounded-md border items-center justify-center ${borderClass} ${
                  disabled ? "bg-surface-subtle opacity-50" : "bg-surface"
                }`}
              >
                <Text className="text-xl font-bold text-ink font-mono">
                  {digit}
                </Text>
              </View>
            );
          })}

          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={handleChangeText}
            editable={!disabled}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={6}
            caretHidden
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            className="absolute inset-0 opacity-0"
          />
        </Pressable>
      </View>
    );
  }
);

import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { RotateCcw } from "lucide-react-native";

export interface ResendCountdownProps {
  cooldownSeconds?: number;
  onResend: () => Promise<void>;
  disabled?: boolean;
}

export function ResendCountdown({
  cooldownSeconds = 60,
  onResend,
  disabled = false,
}: ResendCountdownProps) {
  const [secondsLeft, setSecondsLeft] = useState(cooldownSeconds);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleResend = async () => {
    if (secondsLeft > 0 || isResending || disabled) return;
    setIsResending(true);
    try {
      await onResend();
      setSecondsLeft(cooldownSeconds);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <View className="items-center justify-center mt-2">
      {secondsLeft > 0 ? (
        <Text className="text-sm text-ink-2">
          Gửi lại mã sau{" "}
          <Text className="font-semibold text-ink font-mono">
            {secondsLeft}
          </Text>{" "}
          giây
        </Text>
      ) : (
        <Pressable
          onPress={handleResend}
          disabled={disabled || isResending}
          accessibilityRole="button"
          accessibilityLabel="Gửi lại mã xác thực"
          className={`min-h-[40px] px-3 py-1.5 rounded-md flex-row items-center gap-1.5 active:bg-surface-subtle ${
            disabled || isResending ? "opacity-50" : ""
          }`}
        >
          {isResending ? (
            <ActivityIndicator size="small" color="#1E1E24" />
          ) : (
            <RotateCcw size={15} color="#1E1E24" strokeWidth={2} />
          )}
          <Text className="text-sm font-medium text-brand underline">
            Gửi lại mã xác thực
          </Text>
        </Pressable>
      )}
    </View>
  );
}

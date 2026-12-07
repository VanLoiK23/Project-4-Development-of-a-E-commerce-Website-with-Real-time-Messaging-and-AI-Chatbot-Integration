import React, { useEffect, useState } from "react";
import { Animated, Text, View } from "react-native";
import { Bot } from "lucide-react-native";

function BouncingDot({ delay }: { delay: number }) {
  const [translateY] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(translateY, {
          toValue: -4,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.delay(Math.max(0, 480 - delay)),
      ]),
    );

    animation.start();
    return () => {
      animation.stop();
    };
  }, [delay, translateY]);

  return (
    <Animated.View
      style={{ transform: [{ translateY }] }}
      className="w-1.5 h-1.5 rounded-full bg-ai-ink"
    />
  );
}

export function TypingIndicator() {
  return (
    <View
      className="flex-row items-end gap-2"
      accessibilityLabel="AI đang suy nghĩ"
      accessibilityLiveRegion="polite"
    >
      <View className="w-7 h-7 rounded-full bg-ai-soft items-center justify-center shrink-0">
        <Bot size={15} color="#7C3A06" strokeWidth={2} />
      </View>

      <View className="flex-row items-center gap-2 rounded-2xl rounded-bl-sm border border-line bg-surface px-3.5 py-2.5 shadow-sm">
        <View className="flex-row items-center gap-1">
          <BouncingDot delay={0} />
          <BouncingDot delay={150} />
          <BouncingDot delay={300} />
        </View>
        <Text className="text-xs text-ink-2">AI đang suy nghĩ...</Text>
      </View>
    </View>
  );
}

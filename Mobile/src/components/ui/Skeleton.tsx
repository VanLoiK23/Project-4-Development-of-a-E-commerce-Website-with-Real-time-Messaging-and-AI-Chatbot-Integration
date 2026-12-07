import React, { useEffect, useRef } from "react";
import { Animated, ViewStyle } from "react-native";

export interface SkeletonProps {
  className?: string;
  style?: ViewStyle;
}

export function Skeleton({ className = "", style }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[{ opacity }, style]}
      className={`bg-surface-subtle rounded-md ${className}`}
    />
  );
}

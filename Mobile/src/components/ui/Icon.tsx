import React from "react";
import { LucideIcon } from "lucide-react-native";

interface IconProps {
  icon: LucideIcon;
  size?: number;
  className?: string;
  [key: string]: unknown;
}

export function Icon({ icon: IconComponent, size = 24, className, ...props }: IconProps) {
  return <IconComponent size={size} className={className} {...props} />;
}
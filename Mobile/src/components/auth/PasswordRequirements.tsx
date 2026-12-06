import React from "react";
import { Text, View } from "react-native";
import { Check, X } from "lucide-react-native";
import { checkPasswordRequirements } from "@/lib/validation";

export interface PasswordRequirementsProps {
  password?: string;
  className?: string;
}

export function PasswordRequirements({
  password = "",
  className = "",
}: PasswordRequirementsProps) {
  const rules = checkPasswordRequirements(password);

  const requirements = [
    {
      id: "length",
      label: "Ít nhất 8 ký tự",
      met: rules.minLength,
    },
    {
      id: "letter",
      label: "Chứa ít nhất một chữ cái",
      met: rules.hasLetter,
    },
    {
      id: "number",
      label: "Chứa ít nhất một chữ số",
      met: rules.hasNumber,
    },
  ];

  return (
    <View
      className={`p-3 rounded-md bg-surface-subtle border border-line gap-1.5 ${className}`}
    >
      <Text className="text-xs font-medium text-ink mb-0.5">
        Mật khẩu cần đáp ứng:
      </Text>
      {requirements.map((item) => (
        <View key={item.id} className="flex-row items-center gap-2">
          {item.met ? (
            <Check size={14} color="#15803D" strokeWidth={2.5} />
          ) : (
            <X size={14} color="#6B6E78" strokeWidth={2} />
          )}
          <Text
            className={`text-xs ${
              item.met ? "text-success font-medium" : "text-ink-3"
            }`}
          >
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

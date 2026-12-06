import React from "react";
import { Linking, Pressable, Text, View } from "react-native";
import {
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Smartphone,
} from "lucide-react-native";

export function CustomerFooter() {
  const handleCallHotline = () => {
    void Linking.openURL("tel:18006868");
  };

  const handleSendEmail = () => {
    void Linking.openURL("mailto:loihv.23ite@vku.udn.vn");
  };

  return (
    <View className="w-full bg-brand border-t border-brand-hover px-4 py-6">
      <View className="flex-row items-center mb-3">
        <View className="w-8 h-8 rounded-md bg-brand-hover border border-white/10 items-center justify-center mr-2.5">
          <Smartphone size={18} color="#FFFFFF" strokeWidth={2} />
        </View>
        <Text className="text-base font-bold tracking-tight text-ink-inverse">
          Phone <Text className="font-extrabold text-ai-soft">Store</Text>
        </Text>
      </View>

      <Text className="text-xs text-white/70 leading-relaxed mb-4">
        Nền tảng bán lẻ smartphone chính hãng tích hợp phân tích cảm xúc đa khía
        cạnh (ABSA) và trợ lý gợi ý AI thông minh.
      </Text>

      <View className="flex-row items-center bg-brand-hover/70 border border-white/10 rounded-lg px-3 py-2.5 mb-4">
        <CheckCircle2 size={15} color="#FDECC8" strokeWidth={2} />
        <Text className="text-xs text-white/85 font-medium ml-2 flex-1">
          Minh bạch đánh giá ABSA: Pin · Camera · Hiệu năng · Màn hình
        </Text>
      </View>

      <View className="gap-2 mb-5">
        <Pressable
          onPress={handleCallHotline}
          accessibilityRole="link"
          accessibilityLabel="Gọi hotline 1800 6868"
          className="flex-row items-center py-0.5 active:opacity-75"
        >
          <Phone size={14} color="rgba(255,255,255,0.6)" strokeWidth={2} />
          <Text className="text-xs text-white/75 ml-2">
            Hotline:{" "}
            <Text className="text-ink-inverse font-semibold">1800 6868</Text>{" "}
            (8:00 – 21:30, Miễn phí)
          </Text>
        </Pressable>

        <Pressable
          onPress={handleSendEmail}
          accessibilityRole="link"
          accessibilityLabel="Gửi email tới loihv.23ite@vku.udn.vn"
          className="flex-row items-center py-0.5 active:opacity-75"
        >
          <Mail size={14} color="rgba(255,255,255,0.6)" strokeWidth={2} />
          <Text className="text-xs text-white/75 ml-2">
            Email:{" "}
            <Text className="text-ink-inverse font-semibold">
              loihv.23ite@vku.udn.vn
            </Text>
          </Text>
        </Pressable>

        <View className="flex-row items-center py-0.5">
          <MapPin size={14} color="rgba(255,255,255,0.6)" strokeWidth={2} />
          <Text className="text-xs text-white/75 ml-2">
            Trụ sở: 23 Trần Cao Vân, Đà Nẵng
          </Text>
        </View>
      </View>

      <View className="border-t border-brand-hover pt-4">
        <Text className="text-[11px] text-white/60 text-center">
          © 2026 Phone Store. Bản quyền thuộc về Phone Store.
        </Text>
      </View>
    </View>
  );
}

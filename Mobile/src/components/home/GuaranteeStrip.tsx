import React from "react";
import { Text, View } from "react-native";
import { Headphones, RotateCcw, ShieldCheck, Truck } from "lucide-react-native";

const GUARANTEES = [
  {
    Icon: ShieldCheck,
    title: "100% Chính hãng",
    desc: "Bảo hành tiêu chuẩn toàn quốc",
  },
  {
    Icon: Truck,
    title: "Giao siêu tốc 2h",
    desc: "Miễn phí giao hàng đơn từ 500k",
  },
  {
    Icon: RotateCcw,
    title: "Đổi mới 30 ngày",
    desc: "Nếu có lỗi do nhà sản xuất",
  },
  {
    Icon: Headphones,
    title: "Hỗ trợ 24/7",
    desc: "Đội ngũ kỹ thuật viên tận tình",
  },
];

export function GuaranteeStrip({ className = "" }: { className?: string }) {
  return (
    <View
      className={`bg-surface border-y border-line px-4 py-4 mt-2 ${className}`}
    >
      <View className="flex-row flex-wrap gap-2.5">
        {GUARANTEES.map(({ Icon, title, desc }, idx) => (
          <View
            key={idx}
            className="w-[48.5%] flex-row items-center gap-2.5 p-2.5 rounded-xl bg-surface-subtle/40 border border-line/50"
          >
            <View className="w-9 h-9 rounded-lg bg-brand items-center justify-center shrink-0">
              <Icon size={18} color="#FFFFFF" strokeWidth={2} />
            </View>
            <View className="flex-1 min-w-0">
              <Text numberOfLines={1} className="text-xs font-bold text-ink">
                {title}
              </Text>
              <Text numberOfLines={2} className="text-[10px] text-ink-3 mt-0.5">
                {desc}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

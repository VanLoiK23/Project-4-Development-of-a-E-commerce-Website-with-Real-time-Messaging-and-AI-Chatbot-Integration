import React from "react";
import { Text, View } from "react-native";
import { Award, Layers, MessageSquareText, Sparkles } from "lucide-react-native";

const STEPS = [
  {
    step: "01",
    title: "Đọc đánh giá thật",
    desc: "Thu thập và xác thực hàng nghìn bình luận, đánh giá từ khách hàng đã thực sự sở hữu và sử dụng máy.",
    Icon: MessageSquareText,
  },
  {
    step: "02",
    title: "Tách theo từng khía cạnh",
    desc: "Mô hình AI phân tách cảm xúc chi tiết theo thời lượng pin, độ nét camera, nhiệt độ tản nhiệt và màn hình.",
    Icon: Layers,
  },
  {
    step: "03",
    title: "Xếp hạng theo điều bạn quan tâm",
    desc: "Đề xuất chính xác chiếc điện thoại đạt điểm ABSA cao nhất ở đúng khía cạnh mà bạn ưu tiên.",
    Icon: Award,
  },
];

export function AbsaExplainerSection({
  className = "",
}: {
  className?: string;
}) {
  return (
    <View className={`px-4 py-2 ${className}`}>
      <View className="bg-surface rounded-2xl border border-line/70 p-4 gap-4">
        <View className="items-center gap-2">
          <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-surface-subtle border border-line">
            <Sparkles size={12} color="#C26D0A" />
            <Text className="text-[11px] font-semibold text-ink-2">
              Minh bạch &amp; Khoa học
            </Text>
          </View>

          <Text className="text-xl font-bold tracking-tight text-ink text-center">
            Cách chúng tôi phân tích đánh giá
          </Text>

          <Text className="text-xs text-ink-2 text-center leading-relaxed">
            Điểm số không dựa trên quảng cáo hay cảm tính, mà là kết quả tổng
            hợp có trọng số từ dữ liệu trải nghiệm thực tế.
          </Text>
        </View>

        <View className="gap-3">
          {STEPS.map(({ step, title, desc, Icon }) => (
            <View
              key={step}
              className="p-4 bg-surface border border-line rounded-xl gap-3"
            >
              <View className="flex-row items-center justify-between">
                <View className="w-11 h-11 rounded-xl bg-surface-subtle border border-line/60 items-center justify-center">
                  <Icon size={20} color="#1E1E24" strokeWidth={2} />
                </View>
                <Text className="text-2xl font-bold text-ink-3/40 tracking-wider">
                  {step}
                </Text>
              </View>

              <View className="gap-1">
                <Text className="text-sm font-bold text-ink">{title}</Text>
                <Text className="text-xs text-ink-2 leading-relaxed">
                  {desc}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

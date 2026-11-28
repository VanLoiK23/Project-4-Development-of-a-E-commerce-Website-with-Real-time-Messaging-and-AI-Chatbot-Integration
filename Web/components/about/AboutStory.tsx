import React from "react";
import { CheckCircle2, Award } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

export interface AboutStoryProps {
  className?: string;
}

export function AboutStory({ className }: AboutStoryProps) {
  const commitments = [
    {
      title: "Đánh giá ABSA khách quan theo khía cạnh",
      desc: "Bóc tách độc lập pin, camera, nhiệt độ, màn hình từ phản hồi của khách hàng đã mua và trải nghiệm thực tế.",
    },
    {
      title: "Gợi ý cá nhân hóa dựa trên hành vi",
      desc: "Học mức độ quan tâm của bạn qua hành vi duyệt để xếp hạng điện thoại phù hợp nhất mà không cần nhập bảng hỏi phức tạp.",
    },
    {
      title: "100% Sản phẩm chính hãng phân phối",
      desc: "Cam kết máy mới nguyên seal, nguồn gốc minh bạch, đầy đủ hóa đơn VAT và bảo hành hãng toàn quốc.",
    },
    {
      title: "Minh bạch và bảo vệ quyền riêng tư",
      desc: "Người dùng toàn quyền xem những gì hệ thống đã học, điều chỉnh trọng số hoặc xóa vĩnh viễn lịch sử bất kỳ lúc nào.",
    },
  ];

  return (
    <section
      aria-labelledby="about-story-heading"
      className={cn("py-14 sm:py-20", className)}
    >
      <Container size="xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          {/* Left Visual Highlight Card */}
          <div className="lg:col-span-5 relative flex flex-col">
            <div className="relative rounded-[var(--radius-xl)] overflow-hidden flex flex-col justify-between flex-1 p-8 sm:p-10 shadow-[var(--shadow-xl)] bg-gradient-to-br from-brand via-brand to-brand/80">
              {/* Decorative circle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/10 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-ai/20 blur-2xl"
              />

              <div className="space-y-6 relative z-10">
                <div className="w-14 h-14 rounded-[var(--radius-lg)] bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center text-white shadow-inner">
                  <Icon icon={Award} size={26} />
                </div>

                <div className="space-y-2">
                  <span className="text-xs uppercase tracking-widest text-white/60 font-semibold">
                    Tầm nhìn &amp; Đột phá
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-bold leading-snug text-white">
                    Đánh giá đúng thực tế, mua đúng nhu cầu
                  </h3>
                </div>

                <p className="text-sm text-white/70 leading-relaxed">
                  Người tiêu dùng Việt Nam xứng đáng nhận được thông tin trung
                  thực, không bị chi phối bởi các chiến dịch tiếp thị rầm rộ hay
                  những bài review chung chung.
                </p>
              </div>

              {/* Decorative bottom bar */}
              <div className="relative z-10 mt-8 pt-6 border-t border-white/20">
                <p className="text-xs text-white/50 italic">
                  "Dữ liệu trung thực là nền tảng của quyết định đúng đắn."
                </p>
              </div>
            </div>
          </div>

          {/* Right Narrative & Commitments */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <span className="inline-block text-xs font-bold uppercase tracking-wider text-brand px-3 py-1 rounded-[var(--radius-full)] bg-brand/10 border border-brand/20">
                Sứ mệnh của chúng tôi
              </span>
              <h2
                id="about-story-heading"
                className="text-2xl sm:text-3xl font-bold text-ink"
              >
                Hệ thống bán lẻ điện thoại lấy{" "}
                <span className="text-brand">minh bạch dữ liệu</span> làm trọng
                tâm
              </h2>
              <p className="text-sm sm:text-base text-ink-2 leading-relaxed">
                Khi chọn mua một chiếc smartphone, mỗi người có một ưu tiên khác
                nhau: một tài xế công nghệ cần pin trâu và GPS nhạy; một game thủ
                cần màn hình tần số quét cao và tản nhiệt mát mẻ; một người sáng
                tạo nội dung cần camera chụp thiếu sáng ấn tượng.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {commitments.map((item, idx) => (
                <div
                  key={idx}
                  className="group p-4 rounded-[var(--radius-lg)] bg-surface border border-line space-y-2 shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] hover:border-brand/30 hover:bg-brand/[0.02] transition-all duration-200 cursor-default"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 shrink-0 w-6 h-6 rounded-full bg-pos/10 flex items-center justify-center group-hover:bg-pos/20 transition-colors duration-200">
                      <Icon icon={CheckCircle2} size={14} className="text-pos" />
                    </div>
                    <h3 className="text-sm font-semibold text-ink group-hover:text-brand transition-colors duration-200">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-xs text-ink-2 leading-relaxed pl-8">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

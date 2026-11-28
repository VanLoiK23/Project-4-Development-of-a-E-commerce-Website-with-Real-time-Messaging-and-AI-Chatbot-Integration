import React from "react";
import Image from "next/image";
import { BadgeCheck, Headset, Tag } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

export interface AboutDetailsProps {
  className?: string;
}

const reasons = [
  {
    title: "Sản phẩm chính hãng",
    description:
      "Cam kết cung cấp sản phẩm chính hãng, nguồn gốc rõ ràng, đầy đủ giấy tờ và bảo hành.",
    icon: BadgeCheck,
    color: "text-brand",
    bg: "bg-brand/10",
    hoverBorder: "hover:border-brand/40",
    hoverBg: "hover:bg-brand/[0.03]",
  },
  {
    title: "Giá cả cạnh tranh",
    description:
      "Luôn nỗ lực mang đến mức giá hợp lý cùng nhiều ưu đãi thiết thực cho khách hàng.",
    icon: Tag,
    color: "text-ai",
    bg: "bg-ai/10",
    hoverBorder: "hover:border-ai/40",
    hoverBg: "hover:bg-ai/[0.03]",
  },
  {
    title: "Dịch vụ tận tâm",
    description:
      "Đội ngũ chuyên nghiệp sẵn sàng tư vấn, hỗ trợ và giải đáp mọi thắc mắc của bạn.",
    icon: Headset,
    color: "text-pos",
    bg: "bg-pos/10",
    hoverBorder: "hover:border-pos/40",
    hoverBg: "hover:bg-pos/[0.03]",
  },
];

const team = [
  {
    name: "Huỳnh Văn Lợi",
    role: "Giám đốc điều hành",
    image: "https://i.ibb.co/1GB3wTsX/images.jpg",
  },
  {
    name: "Phạm Thị Khánh Đoan",
    role: "Quản lý kinh doanh",
    image: "https://i.ibb.co/0yTrKzQw/mau-ao-polo-dong-phuc-fpt-telecom.jpg",
  },
  {
    name: "Hoàng Phan Hà",
    role: "Kỹ thuật viên",
    image: "https://i.ibb.co/HLnFsj4z/anh-1-1.jpg",
  },
];

export function AboutDetails({ className }: AboutDetailsProps) {
  return (
    <div className={cn("space-y-0", className)}>
      {/* Introduction */}
      <section
        aria-labelledby="about-introduction-heading"
        className="py-14 sm:py-20"
      >
        <Container size="xl">
          <div className="mx-auto max-w-4xl rounded-[var(--radius-xl)] border border-line bg-gradient-to-br from-surface-subtle via-surface to-surface-subtle px-8 py-10 text-center sm:px-12 sm:py-14 shadow-[var(--shadow-md)]">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-ink-2 px-3 py-1 rounded-[var(--radius-full)] bg-surface border border-line">
              Về Phone Store
            </span>
            <h2
              id="about-introduction-heading"
              className="mt-4 text-2xl font-bold sm:text-3xl bg-gradient-to-r from-brand to-ai bg-clip-text text-transparent"
            >
              Giới thiệu
            </h2>
            <div className="mt-6 space-y-3 text-sm leading-relaxed text-ink-2 sm:text-base max-w-2xl mx-auto">
              <p>
                <strong className="text-ink">Phone Store</strong> là địa chỉ tin
                cậy cung cấp điện thoại, máy tính bảng, phụ kiện và các thiết bị
                công nghệ chính hãng từ những thương hiệu hàng đầu.
              </p>
              <p>
                Với phương châm{" "}
                <em className="text-brand font-medium not-italic">
                  "Chất lượng tạo niềm tin"
                </em>
                , chúng tôi không ngừng nâng cao chất lượng dịch vụ, mang đến
                trải nghiệm mua sắm tiện lợi, an toàn và minh bạch. Sản phẩm có
                nguồn gốc rõ ràng, đi kèm chính sách bảo hành và đổi trả minh
                bạch.
              </p>
              <p>
                Phone Store kết hợp nền tảng thương mại điện tử với dịch vụ tư
                vấn tận tâm, hỗ trợ khách hàng lựa chọn sản phẩm phù hợp và giao
                hàng trên toàn quốc.
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* Reasons */}
      <section
        aria-labelledby="about-reasons-heading"
        className="py-14 sm:py-20 bg-surface-subtle/40"
      >
        <Container size="xl" className="space-y-10">
          <div className="space-y-3 text-center">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-ink-2 px-3 py-1 rounded-[var(--radius-full)] bg-surface border border-line">
              Lý do lựa chọn
            </span>
            <h2
              id="about-reasons-heading"
              className="text-2xl font-bold text-ink sm:text-3xl"
            >
              Tại sao chọn chúng tôi?
            </h2>
            <div className="mx-auto h-1 w-16 rounded-full bg-gradient-to-r from-brand to-ai" />
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {reasons.map((reason) => (
              <article
                key={reason.title}
                className={cn(
                  "group rounded-[var(--radius-xl)] border border-line bg-surface p-7 text-center shadow-[var(--shadow-sm)] transition-all duration-200 hover:shadow-[var(--shadow-lg)] hover:-translate-y-1 cursor-default",
                  reason.hoverBorder,
                  reason.hoverBg
                )}
              >
                <div
                  className={cn(
                    "mx-auto flex h-14 w-14 items-center justify-center rounded-[var(--radius-xl)] border border-line transition-transform duration-200 group-hover:scale-110",
                    reason.bg,
                    reason.color
                  )}
                >
                  <Icon icon={reason.icon} size={24} />
                </div>
                <h3
                  className={cn(
                    "mt-5 text-base font-bold text-ink transition-colors duration-200",
                    `group-hover:${reason.color}`
                  )}
                >
                  {reason.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">
                  {reason.description}
                </p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* Mission & Vision */}
      <section
        aria-labelledby="about-mission-heading"
        className="relative py-14 sm:py-20 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-brand/5 via-surface to-ai/5"
        />
        <Container size="xl">
          <div className="mx-auto max-w-3xl space-y-5 text-center">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-ink-2 px-3 py-1 rounded-[var(--radius-full)] bg-surface border border-line">
              Điều chúng tôi hướng đến
            </span>
            <h2
              id="about-mission-heading"
              className="text-2xl font-bold text-ink sm:text-3xl"
            >
              Sứ mệnh &amp; Tầm nhìn
            </h2>
            <p className="text-sm leading-relaxed text-ink-2 sm:text-base">
              Chúng tôi không chỉ mang đến sản phẩm công nghệ mà còn giúp khách
              hàng tiếp cận những lựa chọn phù hợp một cách dễ dàng. Phone Store
              luôn nỗ lực trở thành thương hiệu uy tín, đáp ứng nhu cầu của người
              tiêu dùng bằng thông tin minh bạch và dịch vụ tận tâm.
            </p>
            <blockquote className="relative mx-auto max-w-xl rounded-[var(--radius-lg)] border border-brand/20 bg-brand/5 px-6 py-5 text-left text-sm font-medium italic text-ink sm:text-base shadow-[var(--shadow-sm)]">
              <span
                aria-hidden="true"
                className="absolute -top-3 left-5 text-4xl text-brand/30 leading-none select-none font-serif"
              >
                "
              </span>
              Công nghệ là chìa khóa mở ra tương lai. Phone Store đồng hành cùng
              bạn trên hành trình ấy.
            </blockquote>
          </div>
        </Container>
      </section>

      {/* Team */}
      <section
        aria-labelledby="about-team-heading"
        className="py-14 sm:py-20 bg-surface-subtle/40"
      >
        <Container size="xl" className="space-y-10">
          <div className="space-y-3 text-center">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-ink-2 px-3 py-1 rounded-[var(--radius-full)] bg-surface border border-line">
              Những người đồng hành
            </span>
            <h2
              id="about-team-heading"
              className="text-2xl font-bold text-ink sm:text-3xl"
            >
              Đội ngũ của chúng tôi
            </h2>
            <div className="mx-auto h-1 w-16 rounded-full bg-gradient-to-r from-brand to-ai" />
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((member) => (
              <article
                key={member.name}
                className="group overflow-hidden rounded-[var(--radius-xl)] border border-line bg-surface text-center shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-lg)] hover:-translate-y-1 hover:border-brand/30 transition-all duration-200 cursor-default"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-surface-subtle">
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {/* Overlay on hover */}
                  <div className="absolute inset-0 bg-gradient-to-t from-brand/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>
                <div className="p-5">
                  <h3 className="text-base font-bold text-ink group-hover:text-brand transition-colors duration-200">
                    {member.name}
                  </h3>
                  <p className="mt-1 text-sm text-ink-2">{member.role}</p>
                </div>
              </article>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}

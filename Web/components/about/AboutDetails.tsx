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
  },
  {
    title: "Giá cả cạnh tranh",
    description:
      "Luôn nỗ lực mang đến mức giá hợp lý cùng nhiều ưu đãi thiết thực cho khách hàng.",
    icon: Tag,
  },
  {
    title: "Dịch vụ tận tâm",
    description:
      "Đội ngũ chuyên nghiệp sẵn sàng tư vấn, hỗ trợ và giải đáp mọi thắc mắc của bạn.",
    icon: Headset,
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
    <div className={cn("space-y-4", className)}>
      <section
        aria-labelledby="about-introduction-heading"
        className="py-12 sm:py-16"
      >
        <Container size="xl">
          <div className="mx-auto max-w-4xl rounded-[var(--radius-xl)] border border-line bg-surface-subtle/60 px-6 py-8 text-center sm:px-10 sm:py-12">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-2">
              Về Phone Store
            </span>
            <h2
              id="about-introduction-heading"
              className="mt-2 text-2xl font-bold text-brand sm:text-3xl"
            >
              Giới thiệu
            </h2>
            <div className="mt-5 space-y-3 text-sm leading-relaxed text-ink-2 sm:text-base">
              <p>
                <strong>Phone Store</strong> là địa chỉ tin cậy cung cấp điện
                thoại, máy tính bảng, phụ kiện và các thiết bị công nghệ chính
                hãng từ những thương hiệu hàng đầu.
              </p>
              <p>
                Với phương châm <em>“Chất lượng tạo niềm tin”</em>, chúng tôi
                không ngừng nâng cao chất lượng dịch vụ, mang đến trải nghiệm
                mua sắm tiện lợi, an toàn và minh bạch. Sản phẩm có nguồn gốc rõ
                ràng, đi kèm chính sách bảo hành và đổi trả minh bạch.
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

      <section
        aria-labelledby="about-reasons-heading"
        className="py-12 sm:py-16"
      >
        <Container size="xl" className="space-y-8">
          <div className="space-y-3 text-center">
            <h2
              id="about-reasons-heading"
              className="text-2xl font-bold text-brand sm:text-3xl"
            >
              Tại sao chọn chúng tôi?
            </h2>
            <div className="mx-auto h-1 w-12 rounded-full bg-brand" />
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {reasons.map((reason) => (
              <article
                key={reason.title}
                className="rounded-[var(--radius-lg)] border border-line bg-surface p-6 text-center shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow-md)]"
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] border border-line bg-surface-subtle text-brand">
                  <Icon icon={reason.icon} size={22} />
                </div>
                <h3 className="mt-4 text-base font-bold text-ink">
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

      <section
        aria-labelledby="about-mission-heading"
        className="border-y border-line bg-surface-subtle/60 py-12 sm:py-16"
      >
        <Container size="xl">
          <div className="mx-auto max-w-3xl space-y-4 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-2">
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
              luôn nỗ lực trở thành thương hiệu uy tín, đáp ứng nhu cầu của
              người tiêu dùng bằng thông tin minh bạch và dịch vụ tận tâm.
            </p>
            <blockquote className="border-l-4 border-brand px-5 py-2 text-left text-sm font-medium italic text-ink sm:text-base">
              “Công nghệ là chìa khóa mở ra tương lai. Phone Store đồng hành
              cùng bạn trên hành trình ấy.”
            </blockquote>
          </div>
        </Container>
      </section>

      <section aria-labelledby="about-team-heading" className="py-12 sm:py-16">
        <Container size="xl" className="space-y-8">
          <div className="space-y-3 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-2">
              Những người đồng hành
            </span>
            <h2
              id="about-team-heading"
              className="text-2xl font-bold text-ink sm:text-3xl"
            >
              Đội ngũ của chúng tôi
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((member) => (
              <article
                key={member.name}
                className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface text-center shadow-[var(--shadow-sm)]"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-surface-subtle">
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-5">
                  <h3 className="text-base font-bold text-brand">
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

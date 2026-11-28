import React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, Compass } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

export interface AboutHeroProps {
  className?: string;
}

export function AboutHero({ className }: AboutHeroProps) {
  return (
    <section
      aria-labelledby="about-hero-heading"
      className={cn(
        "relative py-16 sm:py-20 lg:py-28 overflow-hidden",
        className
      )}
    >
      {/* Gradient background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-br from-brand/10 via-surface to-ai/5"
      />
      {/* Decorative blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-32 h-[480px] w-[480px] rounded-full bg-brand/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-[360px] w-[360px] rounded-full bg-ai/10 blur-3xl"
      />

      <Container size="xl">
        <div className="max-w-3xl mx-auto text-center space-y-8">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-[var(--radius-full)] bg-brand/10 border border-brand/20 text-xs font-semibold text-brand shadow-[var(--shadow-sm)] backdrop-blur-sm">
            <Icon icon={Sparkles} size={14} className="text-ai" />
            <span>Nền tảng mua sắm smartphone thế hệ mới</span>
          </div>

          {/* Heading */}
          <h1
            id="about-hero-heading"
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-ink font-heading leading-tight"
          >
            Chuẩn mực mới trong{" "}
            <span className="text-brand relative">
              lựa chọn smartphone
              <span
                aria-hidden="true"
                className="absolute -bottom-1 left-0 w-full h-[3px] rounded-full bg-gradient-to-r from-brand to-ai"
              />
            </span>{" "}
            thông minh
          </h1>

          {/* Description */}
          <p className="text-base sm:text-lg text-ink-2 leading-relaxed max-w-2xl mx-auto">
            Chúng tôi xóa bỏ rào cản giữa thông số quảng cáo và thực tế sử
            dụng. Với công nghệ phân tích cảm xúc đa khía cạnh{" "}
            <strong className="text-ink font-semibold">(ABSA)</strong> và gợi ý
            cá nhân hóa, bạn luôn tìm được chiếc máy đúng nhu cầu thực tế.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link href="/products">
              <Button
                variant="primary"
                className="group w-full sm:w-auto h-12 px-7 font-semibold text-sm rounded-[var(--radius-full)] shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)] transition-all duration-200 hover:-translate-y-0.5"
              >
                <span>Khám phá sản phẩm</span>
                <Icon
                  icon={ArrowRight}
                  size={16}
                  className="ml-1 transition-transform duration-200 group-hover:translate-x-1"
                />
              </Button>
            </Link>
            <Link href="/recommendation">
              <Button
                variant="secondary"
                className="group w-full sm:w-auto h-12 px-7 font-semibold text-sm rounded-[var(--radius-full)] border-brand/30 hover:border-brand hover:bg-brand/5 transition-all duration-200 hover:-translate-y-0.5"
              >
                <Icon icon={Compass} size={16} className="text-ai" />
                <span>Trải nghiệm Gợi ý AI</span>
              </Button>
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}

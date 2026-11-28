import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { CompareView } from "@/components/compare/CompareView";

interface ComparePageProps {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{
    variants?: string;
  }>;
}

export async function generateMetadata({
  params,
}: ComparePageProps): Promise<Metadata> {
  const { slug } = await params;

  if (!slug || !slug.includes("-vs-")) {
    return {
      title: "So sánh điện thoại",
    };
  }

  const names = slug
    .split("-vs-")
    .map((s) =>
      s
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    )
    .join(" vs ");

  return {
    title: `So sánh ${names} – Thông số & Đánh giá thực tế`,
    description: `Bảng so sánh chi tiết cấu hình, hiệu năng, màn hình, camera, pin và đánh giá thực tế của ${names}.`,
  };
}

export default async function ComparePage({
  params,
  searchParams,
}: ComparePageProps) {
  const { slug } = await params;
  const { variants } = await searchParams;

  // Comparison pages must contain "-vs-" separating product slugs
  if (!slug || !slug.includes("-vs-")) {
    notFound();
  }

  return (
    <AppShell>
      <CompareView initialSlugs={slug} initialVariants={variants} />
    </AppShell>
  );
}

import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { Container } from "@/components/layout/Container";
import { ErrorState } from "@/components/ui/ErrorState";
import { ProductDetailView } from "@/components/product/detail/ProductDetailView";
import { getProductBySlug, getRelatedProducts } from "@/api/products";

interface ProductPageProps {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{
    state?: string;
    requestId?: string;
  }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const res = await getProductBySlug(slug);

  if (!res.ok) {
    return {
      title: "Chi tiết sản phẩm – Phone Store",
      description: "Xem chi tiết điện thoại, bảng thông số kỹ thuật và phân tích đánh giá ABSA.",
    };
  }

  const product = res.data;
  return {
    title: `${product.name} – Bảng thông số & Đánh giá ABSA`,
    description:
      product.sortDesc ||
      `Chi tiết điện thoại ${product.name}, giá bán ưu đãi, đánh giá thực tế và phân tích cảm xúc ABSA từ người dùng.`,
  };
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: ProductPageProps) {
  const { slug } = await params;
  const { state, requestId } = await searchParams;

  const res = await getProductBySlug(slug, {
    state: state === "error" ? "error" : "default",
  });

  if (!res.ok) {
    return (
      <AppShell>
        <Container size="xl" className="py-12 sm:py-16">
          <ErrorState
            title="Không thể tải thông tin sản phẩm"
            message={res.error}
          />
        </Container>
      </AppShell>
    );
  }

  const product = res.data;
  const relatedProducts = await getRelatedProducts(slug, product.brand, 4);

  return (
    <AppShell>
      <Container size="xl" className="py-6 sm:py-8 lg:py-10">
        <ProductDetailView
          product={product}
          relatedProducts={relatedProducts}
          recommendationRequestId={requestId ?? null}
        />
      </Container>
    </AppShell>
  );
}

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/Skeleton";

export default function ProductDetailLoading() {
  return (
    <AppShell>
      <Container size="xl" className="py-6 sm:py-8 lg:py-10 space-y-10">
        {/* Breadcrumb Skeleton */}
        <div className="flex gap-2 items-center">
          <Skeleton className="h-4 w-16 rounded-xs" />
          <span className="text-ink-3">/</span>
          <Skeleton className="h-4 w-20 rounded-xs" />
          <span className="text-ink-3">/</span>
          <Skeleton className="h-4 w-32 rounded-xs" />
        </div>

        {/* Hero Section Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Gallery Left Skeleton */}
          <div className="lg:col-span-6 space-y-4">
            <Skeleton className="aspect-square w-full rounded-2xl border border-line" />
            <div className="flex gap-3">
              <Skeleton className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl" />
              <Skeleton className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl" />
              <Skeleton className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl" />
              <Skeleton className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl" />
            </div>
          </div>

          {/* Purchase Info Right Skeleton */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-8 w-4/5 rounded-md" />
              <div className="flex gap-3">
                <Skeleton className="h-4 w-28 rounded-xs" />
                <Skeleton className="h-4 w-20 rounded-xs" />
              </div>
            </div>

            {/* Price block skeleton */}
            <Skeleton className="h-20 w-full rounded-xl" />

            {/* Specs pills skeleton */}
            <div className="flex gap-2">
              <Skeleton className="h-6 w-28 rounded-md" />
              <Skeleton className="h-6 w-24 rounded-md" />
              <Skeleton className="h-6 w-32 rounded-md" />
            </div>

            {/* Variants skeleton */}
            <div className="space-y-3 pt-3">
              <Skeleton className="h-4 w-32 rounded-xs" />
              <div className="flex gap-2">
                <Skeleton className="h-10 w-24 rounded-xl" />
                <Skeleton className="h-10 w-24 rounded-xl" />
                <Skeleton className="h-10 w-24 rounded-xl" />
              </div>
            </div>

            {/* CTAs skeleton */}
            <div className="flex gap-3 pt-4">
              <Skeleton className="h-12 flex-1 rounded-xl" />
              <Skeleton className="h-12 flex-1 rounded-xl" />
            </div>

            {/* ABSA Summary card skeleton */}
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
        </div>

        {/* Specs Accordion Skeleton */}
        <div className="space-y-3 pt-6 border-t border-line">
          <Skeleton className="h-7 w-48 rounded-md" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
        </div>
      </Container>
    </AppShell>
  );
}

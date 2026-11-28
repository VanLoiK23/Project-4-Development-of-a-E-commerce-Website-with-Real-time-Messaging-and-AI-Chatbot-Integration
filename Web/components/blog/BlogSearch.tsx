"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Icon } from "@/components/ui/Icon";

export interface BlogSearchProps {
  defaultValue?: string;
}

export function BlogSearch({ defaultValue = "" }: BlogSearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryParam = searchParams.get("q") || "";

  // Track previous query param to reset search term during render without an effect
  const [prevQueryParam, setPrevQueryParam] = useState(queryParam);
  const [searchTerm, setSearchTerm] = useState(defaultValue || queryParam);
  const [isPending, startTransition] = useTransition();

  if (queryParam !== prevQueryParam) {
    setPrevQueryParam(queryParam);
    setSearchTerm(queryParam);
  }

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      const currentQ = searchParams.get("q") || "";
      if (searchTerm.trim() !== currentQ.trim()) {
        const params = new URLSearchParams(searchParams.toString());
        if (searchTerm.trim()) {
          params.set("q", searchTerm.trim());
          params.delete("page"); // reset to page 1 on new search
        } else {
          params.delete("q");
        }
        startTransition(() => {
          router.push(`/blog?${params.toString()}`);
        });
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchTerm, router, searchParams]);

  return (
    <div className="relative w-full max-w-xs">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-3">
        <Icon icon={Search} size={16} />
      </div>
      <input
        type="search"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Tìm kiếm bài viết..."
        className="w-full pl-9 pr-8 py-1.5 rounded-[var(--radius-full)] bg-surface text-ink text-xs sm:text-sm border border-line focus:outline-none focus:border-brand transition-colors"
        aria-label="Tìm kiếm bài viết theo từ khóa"
      />
      {searchTerm && (
        <button
          type="button"
          onClick={() => setSearchTerm("")}
          className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-ink-3 hover:text-ink transition-colors"
          aria-label="Xóa từ khóa tìm kiếm"
        >
          <Icon icon={X} size={14} />
        </button>
      )}
      {isPending && (
        <div className="absolute right-8 top-1/2 -translate-y-1/2">
          <div className="w-3 h-3 border-2 border-brand border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}

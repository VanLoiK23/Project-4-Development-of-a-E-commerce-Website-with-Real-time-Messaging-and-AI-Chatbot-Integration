import React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

export interface BlogPaginationProps {
  currentPage: number;
  totalPages: number;
  category?: string;
  searchQuery?: string;
  className?: string;
}

export function BlogPagination({
  currentPage,
  totalPages,
  category = "all",
  searchQuery = "",
  className,
}: BlogPaginationProps) {
  // Always display at least page 1 even if totalPages is 1
  const safeTotalPages = Math.max(1, totalPages);
  const safeCurrentPage = Math.max(1, Math.min(currentPage, safeTotalPages));

  const buildHref = (page: number) => {
    const params = new URLSearchParams();
    if (category && category !== "all") {
      params.set("category", category);
    }
    if (searchQuery.trim()) {
      params.set("q", searchQuery.trim());
    }
    if (page > 1) {
      params.set("page", page.toString());
    }
    const query = params.toString();
    return query ? `/blog?${query}` : "/blog";
  };

  const hasPrev = safeCurrentPage > 1;
  const hasNext = safeCurrentPage < safeTotalPages;

  return (
    <nav
      role="navigation"
      aria-label="Phân trang danh sách bài viết"
      className={cn(
        "flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-8 pb-4",
        className
      )}
    >
      {/* Nút Trang Trước */}
      {hasPrev ? (
        <Link
          href={buildHref(safeCurrentPage - 1)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs sm:text-sm font-semibold rounded-[var(--radius-md)] border border-line bg-surface text-ink hover:bg-surface-subtle transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-focus-ring)]"
          aria-label="Chuyển đến trang trước"
        >
          <Icon icon={ChevronLeft} size={16} />
          <span>Trang trước</span>
        </Link>
      ) : (
        <span
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs sm:text-sm font-medium rounded-[var(--radius-md)] border border-line/60 bg-surface text-ink-3 opacity-40 cursor-not-allowed select-none"
          aria-disabled="true"
        >
          <Icon icon={ChevronLeft} size={16} />
          <span>Trang trước</span>
        </span>
      )}

      {/* Danh sách số trang */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {Array.from({ length: safeTotalPages }, (_, i) => i + 1).map((p) => {
          const isCurrent = p === safeCurrentPage;

          if (isCurrent) {
            return (
              <span
                key={p}
                className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center text-xs sm:text-sm font-bold rounded-[var(--radius-full)] bg-brand text-ink-inverse border border-brand shadow-[var(--shadow-sm)]"
                aria-current="page"
                aria-label={`Trang ${p}, trang hiện tại`}
              >
                {p}
              </span>
            );
          }

          return (
            <Link
              key={p}
              href={buildHref(p)}
              className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center text-xs sm:text-sm font-medium rounded-[var(--radius-full)] bg-surface text-ink-2 border border-line hover:bg-surface-subtle hover:text-ink hover:border-brand/40 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-focus-ring)]"
              aria-label={`Chuyển đến trang ${p}`}
            >
              {p}
            </Link>
          );
        })}
      </div>

      {/* Nút Trang Sau */}
      {hasNext ? (
        <Link
          href={buildHref(safeCurrentPage + 1)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs sm:text-sm font-semibold rounded-[var(--radius-md)] border border-line bg-surface text-ink hover:bg-surface-subtle transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-focus-ring)]"
          aria-label="Chuyển đến trang sau"
        >
          <span>Trang sau</span>
          <Icon icon={ChevronRight} size={16} />
        </Link>
      ) : (
        <span
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs sm:text-sm font-medium rounded-[var(--radius-md)] border border-line/60 bg-surface text-ink-3 opacity-40 cursor-not-allowed select-none"
          aria-disabled="true"
        >
          <span>Trang sau</span>
          <Icon icon={ChevronRight} size={16} />
        </span>
      )}
    </nav>
  );
}

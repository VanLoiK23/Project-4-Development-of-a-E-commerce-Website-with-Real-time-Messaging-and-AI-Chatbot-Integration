"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { LucideIcon, Inbox } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;

  // Dành cho Client Component
  onAction?: () => void;

  // Dành cho Server Component
  actionHref?: string;

  className?: string;
}

export function EmptyState({
  icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center p-8 sm:p-12 bg-surface rounded-xl border border-line",
        className
      )}
    >
      <div className="w-14 h-14 rounded-full bg-surface-subtle flex items-center justify-center mb-4 text-ink-3">
        <Icon icon={icon} size={28} />
      </div>

      <h3 className="text-lg font-semibold text-ink mb-1.5">
        {title}
      </h3>

      {description && (
        <p className="text-sm text-ink-2 max-w-md mb-6">
          {description}
        </p>
      )}

      {actionLabel && actionHref && (
        <Link href={actionHref} className="p-3 px-5 border border-[#D1D5DB] rounded-2xl">            {actionLabel}
        </Link>
      )}

      {actionLabel && !actionHref && onAction && (
        <Button
          variant="secondary"
          size="md"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
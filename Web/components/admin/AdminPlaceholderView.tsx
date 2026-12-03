import React from "react";
import Link from "next/link";
import { ArrowRight, Construction, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";

export interface AdminPlaceholderViewProps {
  title: string;
  groupName?: string;
  description: string;
  endpointHint?: string;
}

export function AdminPlaceholderView({
  title,
  groupName,
  description,
  endpointHint,
}: AdminPlaceholderViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {groupName && <Badge variant="default">{groupName}</Badge>}
            <Badge variant="info">Đang chuẩn bị giao diện</Badge>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            {title}
          </h1>
          <p className="max-w-2xl text-sm text-ink-2">{description}</p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-surface px-6 py-12 text-center shadow-sm sm:px-10 sm:py-16">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-subtle text-ink-2">
          <Icon icon={Construction} size={28} />
        </div>
        <h2 className="text-lg font-semibold text-ink">
          Module &ldquo;{title}&rdquo; đang được hoàn thiện
        </h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-2">
          Đường dẫn này đã được tích hợp sẵn vào thanh điều hướng và khung bố cục Admin
          chung để thuận tiện cho quá trình phát triển từng phân hệ.
        </p>

        {endpointHint && (
          <p className="mt-3 rounded-lg border border-line bg-canvas px-3 py-1.5 font-mono text-xs text-ink-2">
            Backend endpoint dự kiến: {endpointHint}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/admin/customers"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-medium text-ink-inverse transition-colors hover:bg-brand-hover"
          >
            <Icon icon={Users} size={17} />
            <span>Mở Quản lý khách hàng</span>
            <Icon icon={ArrowRight} size={15} />
          </Link>
          <Link
            href="/admin"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
          >
            <span>Về tổng quan</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

"use client";

import React from "react";
import { Calendar, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import type { DashboardPeriod } from "@/types/admin-dashboard";
import {
  DASHBOARD_PERIOD_OPTIONS,
  formatDateRangeDisplay,
} from "@/components/admin/dashboard/dashboard-utils";

export interface DashboardFilterBarProps {
  period: DashboardPeriod;
  draftFromDate: string;
  draftToDate: string;
  appliedFromDate?: string | null;
  appliedToDate?: string | null;
  dateError: string | null;
  isRefreshing: boolean;
  lastUpdatedText: string | null;
  onSelectPeriod: (period: DashboardPeriod) => void;
  onDraftFromDateChange: (value: string) => void;
  onDraftToDateChange: (value: string) => void;
  onApplyCustomRange: () => void;
  onRefreshAll: () => void;
}

export function DashboardFilterBar({
  period,
  draftFromDate,
  draftToDate,
  appliedFromDate,
  appliedToDate,
  dateError,
  isRefreshing,
  lastUpdatedText,
  onSelectPeriod,
  onDraftFromDateChange,
  onDraftToDateChange,
  onApplyCustomRange,
  onRefreshAll,
}: DashboardFilterBarProps) {
  const rangeDisplay = formatDateRangeDisplay(appliedFromDate, appliedToDate);

  return (
    <section
      aria-label="Điều khiển bộ lọc thời gian Dashboard"
      className="rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Tổng quan kinh doanh
            </h1>
            {rangeDisplay && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink-2">
                <Icon icon={Calendar} size={13} />
                <span>{rangeDisplay}</span>
              </span>
            )}
          </div>
          <p className="text-sm text-ink-2">
            Theo dõi doanh thu, đơn hàng, tồn kho cần xử lý và cảm xúc khách hàng theo thời gian thực.
            {lastUpdatedText && (
              <span className="ml-2 text-xs text-ink-3">
                · Cập nhật lúc {lastUpdatedText}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Chọn mốc thời gian"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-line bg-canvas p-1"
          >
            {DASHBOARD_PERIOD_OPTIONS.map((option) => {
              const active = period === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onSelectPeriod(option.value)}
                  className={cn(
                    "min-h-[34px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                    active
                      ? "bg-brand text-ink-inverse shadow-xs"
                      : "text-ink-2 hover:bg-surface-subtle hover:text-ink"
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onRefreshAll}
            disabled={isRefreshing}
            className="h-[42px] gap-2 px-3.5"
          >
            <Icon
              icon={RefreshCw}
              size={15}
              className={isRefreshing ? "animate-spin" : undefined}
            />
            <span>Làm mới</span>
          </Button>
        </div>
      </div>

      {period === "CUSTOM" && (
        <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-end">
          <div className="grid flex-1 gap-3 sm:max-w-lg sm:grid-cols-2">
            <div>
              <label
                htmlFor="dashboard-from-date"
                className="mb-1 block text-xs font-semibold text-ink-2"
              >
                Từ ngày
              </label>
              <input
                id="dashboard-from-date"
                type="date"
                value={draftFromDate}
                max={draftToDate || undefined}
                onChange={(e) => onDraftFromDateChange(e.target.value)}
                className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </div>
            <div>
              <label
                htmlFor="dashboard-to-date"
                className="mb-1 block text-xs font-semibold text-ink-2"
              >
                Đến ngày
              </label>
              <input
                id="dashboard-to-date"
                type="date"
                value={draftToDate}
                min={draftFromDate || undefined}
                onChange={(e) => onDraftToDateChange(e.target.value)}
                className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onApplyCustomRange}
              className="h-9 px-4"
            >
              Áp dụng khoảng ngày
            </Button>
            {dateError && (
              <p role="alert" className="text-xs font-medium text-danger">
                {dateError}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

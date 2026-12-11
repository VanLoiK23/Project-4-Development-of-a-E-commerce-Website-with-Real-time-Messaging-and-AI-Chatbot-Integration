"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Headset,
  MessageCircleWarning,
  PackageX,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { getDashboardAlertsApi } from "@/api/admin-dashboard";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import type { DashboardAlertsResponse } from "@/types/admin-dashboard";

const POLL_INTERVAL_MS = 45_000;
const THRESHOLD_OPTIONS = [5, 10, 20] as const;

export interface DashboardAlertsBarProps {
  enabled: boolean;
  refreshSignal: number;
}

export function DashboardAlertsBar({
  enabled,
  refreshSignal,
}: DashboardAlertsBarProps) {
  const [threshold, setThreshold] = useState<number>(5);
  const [manualTick, setManualTick] = useState<number>(0);
  const [data, setData] = useState<DashboardAlertsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settledKey, setSettledKey] = useState<string>("");
  const requestSeqRef = useRef(0);

  const queryKey = `${threshold}|${refreshSignal}|${manualTick}`;
  const loading = enabled && settledKey !== queryKey;

  const fetchAlertsSilent = useCallback(async () => {
    if (!enabled) return;
    const seq = ++requestSeqRef.current;
    const res = await getDashboardAlertsApi(threshold);
    if (seq !== requestSeqRef.current) return;
    if (res.ok) {
      setData(res.data);
      setError(null);
    } else {
      setError(res.error);
    }
    setSettledKey(queryKey);
  }, [enabled, threshold, queryKey]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const seq = ++requestSeqRef.current;

    async function run() {
      const res = await getDashboardAlertsApi(threshold);
      if (cancelled || seq !== requestSeqRef.current) return;
      if (res.ok) {
        setData(res.data);
        setError(null);
      } else {
        setError(res.error);
      }
      setSettledKey(queryKey);
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [enabled, threshold, queryKey]);

  // Poll nhẹ mỗi 45s chỉ khi tab đang hiển thị; dọn sạch khi unmount hoặc tab ẩn
  useEffect(() => {
    if (!enabled) return;

    let timerId: number | null = null;

    const clearPoll = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    const startPoll = () => {
      clearPoll();
      if (document.visibilityState !== "visible") return;
      timerId = window.setInterval(() => {
        if (document.visibilityState === "visible") {
          void fetchAlertsSilent();
        }
      }, POLL_INTERVAL_MS);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void fetchAlertsSilent();
        startPoll();
      } else {
        clearPoll();
      }
    };

    startPoll();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearPoll();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled, fetchAlertsSilent]);

  const alertCards = data
    ? [
        {
          key: "pending-orders",
          label: "Đơn chờ xác nhận",
          count: data.pendingConfirmationOrders,
          description: "Đơn COD / đã thanh toán chờ duyệt",
          href: "/admin/orders?status=0",
          icon: Clock,
          urgentTone: "warn" as const,
        },
        {
          key: "cancel-requests",
          label: "Yêu cầu hủy đơn",
          count: data.cancelRequests,
          description: "Khách đang chờ duyệt/từ chối hủy",
          href: "/admin/orders?status=-2",
          icon: XCircle,
          urgentTone: "danger" as const,
        },
        {
          key: "low-stock",
          label: "Sắp hết kho",
          count: data.lowStockVariants,
          description: `Phiên bản còn ≤ ${data.lowStockThreshold} máy`,
          href: `/admin/products?status=1&lowStock=${data.lowStockThreshold}`,
          icon: PackageX,
          urgentTone: "warn" as const,
        },
        {
          key: "unreplied-reviews",
          label: "Bình luận chưa phản hồi",
          count: data.unrepliedReviews,
          description: "Đánh giá hợp lệ chưa trả lời",
          href: "/admin/comments?replyStatus=UNREPLIED",
          icon: MessageCircleWarning,
          urgentTone: "info" as const,
        },
        ...(typeof data.unreadMessages === "number"
          ? [
              {
                key: "unread-messages",
                label: "Tin nhắn chưa đọc",
                count: data.unreadMessages,
                description: "Hội thoại khách hàng cần tư vấn",
                href: "/admin/chat",
                icon: Headset,
                urgentTone: "info" as const,
              },
            ]
          : []),
      ]
    : [];

  const totalActionable = alertCards.reduce((sum, c) => sum + c.count, 0);

  return (
    <section
      aria-label="Việc cần xử lý ngay"
      className="rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-warn-soft text-warn">
            <Icon icon={AlertTriangle} size={16} />
          </div>
          <h2 className="text-sm font-bold text-ink sm:text-base">
            Việc cần xử lý ngay
          </h2>
          {!loading && !error && (
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
                totalActionable > 0
                  ? "bg-warn-soft text-warn"
                  : "bg-success-soft text-success"
              )}
            >
              {totalActionable > 0
                ? `${totalActionable.toLocaleString("vi-VN")} đầu việc`
                : "Không có việc tồn đọng"}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
          <label htmlFor="low-stock-threshold" className="text-xs text-ink-2">
            Ngưỡng sắp hết:
          </label>
          <select
            id="low-stock-threshold"
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="h-8 rounded-md border border-line bg-canvas px-2 text-xs font-semibold text-ink outline-none focus:border-brand"
          >
            {THRESHOLD_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                ≤ {opt} máy
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setManualTick((t) => t + 1)}
            title="Kiểm tra lại cảnh báo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line bg-canvas text-ink-2 transition-colors hover:bg-surface-subtle hover:text-ink cursor-pointer"
          >
            <Icon
              icon={RefreshCw}
              size={14}
              className={loading ? "animate-spin" : undefined}
            />
          </button>
        </div>
      </div>

      {loading && !data ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="rounded-xl border border-line bg-canvas p-4"
            >
              <Skeleton className="h-4 w-28" />
              <Skeleton className="mt-3 h-7 w-16" />
              <Skeleton className="mt-2 h-3 w-36" />
            </div>
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState
          title="Không thể tải cảnh báo vận hành"
          message={error}
          onRetry={() => setManualTick((t) => t + 1)}
          className="py-5"
        />
      ) : (
        <div
          className={cn(
            "grid gap-3 sm:grid-cols-2",
            alertCards.length >= 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"
          )}
        >
          {alertCards.map((item) => {
            const hasItems = item.count > 0;
            const toneStyles =
              !hasItems
                ? "border-line bg-canvas hover:border-brand/50"
                : item.urgentTone === "danger"
                  ? "border-danger/35 bg-danger-soft/45 hover:border-danger"
                  : item.urgentTone === "warn"
                    ? "border-warn/35 bg-warn-soft/50 hover:border-warn"
                    : "border-info/35 bg-info-soft/50 hover:border-info";

            const iconBg = !hasItems
              ? "bg-surface-subtle text-ink-2"
              : item.urgentTone === "danger"
                ? "bg-danger-soft text-danger"
                : item.urgentTone === "warn"
                  ? "bg-warn-soft text-warn"
                  : "bg-info-soft text-info";

            return (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  "group flex flex-col justify-between rounded-xl border p-4 transition-all duration-150 hover:shadow-sm",
                  toneStyles
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    {item.label}
                  </span>
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                      iconBg
                    )}
                  >
                    <Icon icon={item.icon} size={16} />
                  </span>
                </div>

                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-bold tracking-tight text-ink tabular-nums">
                    {item.count.toLocaleString("vi-VN")}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-2 transition-transform group-hover:translate-x-0.5 group-hover:text-ink">
                    <span>Xử lý</span>
                    <Icon icon={ArrowRight} size={12} />
                  </span>
                </div>

                <p className="mt-1.5 text-[11px] text-ink-2">
                  {item.description}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

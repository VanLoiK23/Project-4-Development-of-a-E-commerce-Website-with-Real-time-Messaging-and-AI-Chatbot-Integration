"use client";

import React from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

export interface AdminToastItem {
  id: number;
  variant: "success" | "danger" | "info";
  title: string;
  description?: string;
}

export interface AdminToastStackProps {
  toasts: AdminToastItem[];
  onDismiss: (id: number) => void;
}

export function AdminToastStack({ toasts, onDismiss }: AdminToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Thông báo hệ thống"
      className="fixed right-4 top-4 z-[1400] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 sm:right-6 sm:top-6"
    >
      {toasts.map((toast) => {
        const isError = toast.variant === "danger";
        const icon =
          toast.variant === "success"
            ? CheckCircle2
            : toast.variant === "danger"
              ? XCircle
              : Info;

        const accentStyles = {
          success: "border-success/35 bg-surface text-ink",
          danger: "border-danger/35 bg-surface text-ink",
          info: "border-info/35 bg-surface text-ink",
        }[toast.variant];

        const iconBgStyles = {
          success: "bg-success-soft text-success",
          danger: "bg-danger-soft text-danger",
          info: "bg-info-soft text-info",
        }[toast.variant];

        return (
          <div
            key={toast.id}
            role={isError ? "alert" : "status"}
            className={cn(
              "flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all duration-150",
              accentStyles
            )}
          >
            <div
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                iconBgStyles
              )}
            >
              <Icon icon={icon} size={17} />
            </div>

            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-semibold text-ink">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-ink-2">
                  {toast.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Đóng thông báo"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-subtle hover:text-ink cursor-pointer"
            >
              <Icon icon={X} size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

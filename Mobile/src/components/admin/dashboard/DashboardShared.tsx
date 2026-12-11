import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Calendar, X } from "lucide-react-native";
import { cn } from "@/lib/utils";
import {
  formatShortDate,
  parseIsoDate,
  validateCustomDateRange,
} from "./dashboard-utils";

/* ------------------------------------------------------------------ */
/* Card bọc từng khối                                                  */
/* ------------------------------------------------------------------ */
export function DashboardCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <View
      className={cn(
        "rounded-2xl border border-line bg-surface p-4 gap-3",
        className
      )}
    >
      {children}
    </View>
  );
}

export function SectionHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string | null;
  right?: React.ReactNode;
}) {
  return (
    <View className="flex-row items-start justify-between gap-2">
      <View className="flex-1 min-w-0">
        <Text className="text-base font-bold text-ink">{title}</Text>
        {subtitle ? (
          <Text className="mt-0.5 text-[11px] text-ink-3">{subtitle}</Text>
        ) : null}
      </View>
      {right ?? null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Nút chọn dạng chip (segmented)                                      */
/* ------------------------------------------------------------------ */
export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  disabled,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <View className="flex-row flex-wrap items-center gap-1 self-start rounded-xl border border-line bg-canvas p-1">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={String(opt.value)}
            disabled={disabled}
            onPress={() => onChange(opt.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            className={cn(
              "min-h-[32px] items-center justify-center rounded-lg px-3 py-1.5",
              active ? "bg-brand" : "active:bg-surface-subtle",
              disabled ? "opacity-60" : ""
            )}
          >
            <Text
              className={cn(
                "text-xs font-semibold",
                active ? "text-ink-inverse" : "text-ink-2"
              )}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Trạng thái loading / empty / error gọn cho từng khối                */
/* ------------------------------------------------------------------ */
export function InlineError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View className="items-center gap-2 rounded-xl bg-danger-soft px-4 py-5">
      <Text className="text-center text-xs font-semibold text-danger">
        {message}
      </Text>
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          className="rounded-lg bg-brand px-4 py-2 active:bg-brand-hover"
        >
          <Text className="text-xs font-semibold text-ink-inverse">Thử lại</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function InlineEmpty({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <View className="items-center rounded-xl border border-dashed border-line bg-canvas px-4 py-6">
      <Text className="text-center text-sm font-semibold text-ink">{title}</Text>
      {description ? (
        <Text className="mt-1 text-center text-xs text-ink-2">{description}</Text>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Chọn ngày (bottom-sheet cuộn Ngày / Tháng / Năm)                    */
/* ------------------------------------------------------------------ */
function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function WheelColumn({
  title,
  items,
  selected,
  onSelect,
}: {
  title: string;
  items: number[];
  selected: number;
  onSelect: (value: number) => void;
}) {
  return (
    <View className="flex-1">
      <Text className="mb-1 text-center text-[11px] font-bold text-ink-2">
        {title}
      </Text>
      <ScrollView
        style={{ maxHeight: 220 }}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
      >
        {items.map((item) => {
          const active = item === selected;
          return (
            <Pressable
              key={item}
              onPress={() => onSelect(item)}
              className={cn(
                "mx-1 my-0.5 items-center rounded-lg py-2.5",
                active ? "bg-brand" : "active:bg-surface-subtle"
              )}
            >
              <Text
                className={cn(
                  "text-sm font-semibold",
                  active ? "text-ink-inverse" : "text-ink"
                )}
              >
                {String(item).padStart(2, "0")}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function DashboardDateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const now = useMemo(() => new Date(), []);
  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = now.getFullYear(); y >= now.getFullYear() - 5; y--) list.push(y);
    return list;
  }, [now]);

  const initial = parseIsoDate(value) ?? now;
  const [y, setY] = useState(initial.getFullYear());
  const [m, setM] = useState(initial.getMonth() + 1);
  const [d, setD] = useState(initial.getDate());

  const open = () => {
    const base = parseIsoDate(value) ?? new Date();
    setY(base.getFullYear());
    setM(base.getMonth() + 1);
    setD(base.getDate());
    setVisible(true);
  };

  const confirm = () => {
    const day = Math.min(d, daysInMonth(y, m));
    onChange(
      `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    );
    setVisible(false);
  };

  const dayItems = Array.from({ length: daysInMonth(y, m) }, (_, i) => i + 1);

  return (
    <View className="flex-1">
      <Text className="mb-1 text-[11px] font-semibold text-ink-2">{label}</Text>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={label}
        className="min-h-[42px] flex-row items-center justify-between rounded-xl border border-line bg-canvas px-3 active:bg-surface-subtle"
      >
        <Text className="text-sm font-medium text-ink" numberOfLines={1}>
          {value ? formatShortDate(value) : "Chọn ngày"}
        </Text>
        <Calendar size={16} color="#5A5D68" />
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/40">
          <View className="rounded-t-3xl bg-surface px-4 pb-8 pt-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-bold text-ink">{label}</Text>
              <Pressable onPress={() => setVisible(false)} hitSlop={10}>
                <X size={20} color="#25252B" />
              </Pressable>
            </View>
            <View className="flex-row gap-2">
              <WheelColumn title="Ngày" items={dayItems} selected={Math.min(d, dayItems.length)} onSelect={setD} />
              <WheelColumn title="Tháng" items={Array.from({ length: 12 }, (_, i) => i + 1)} selected={m} onSelect={setM} />
              <WheelColumn title="Năm" items={years} selected={y} onSelect={setY} />
            </View>
            <Pressable
              onPress={confirm}
              className="mt-4 items-center rounded-xl bg-brand py-3 active:bg-brand-hover"
            >
              <Text className="text-sm font-semibold text-ink-inverse">Chọn ngày này</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Bộ chọn khoảng ngày tùy chỉnh (Từ ngày / Đến ngày / Áp dụng)        */
/* ------------------------------------------------------------------ */
export function CustomRangeEditor({
  fromDate,
  toDate,
  error,
  onFromChange,
  onToChange,
  onApply,
}: {
  fromDate: string;
  toDate: string;
  error: string | null;
  onFromChange: (iso: string) => void;
  onToChange: (iso: string) => void;
  onApply: () => void;
}) {
  return (
    <View className="gap-2.5 rounded-xl border border-line bg-canvas p-3">
      <View className="flex-row gap-2.5">
        <DashboardDateField label="Từ ngày" value={fromDate} onChange={onFromChange} />
        <DashboardDateField label="Đến ngày" value={toDate} onChange={onToChange} />
      </View>
      {error ? (
        <Text className="text-xs font-medium text-danger">{error}</Text>
      ) : null}
      <Pressable
        onPress={onApply}
        accessibilityRole="button"
        className="items-center rounded-xl bg-brand py-2.5 active:bg-brand-hover"
      >
        <Text className="text-xs font-semibold text-ink-inverse">Áp dụng khoảng ngày</Text>
      </Pressable>
    </View>
  );
}

/** Hook nhỏ gom state "nháp + đã áp dụng + lỗi" cho một khoảng ngày tùy chỉnh. */
export function useCustomRangeState(initial: { fromDate: string; toDate: string }) {
  const [draftFrom, setDraftFrom] = useState(initial.fromDate);
  const [draftTo, setDraftTo] = useState(initial.toDate);
  const [applied, setApplied] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  const apply = (): boolean => {
    const err = validateCustomDateRange(draftFrom, draftTo);
    if (err) {
      setError(err);
      return false;
    }
    setError(null);
    setApplied({ fromDate: draftFrom, toDate: draftTo });
    return true;
  };

  /** Đồng bộ từ bộ lọc toàn cục (không validate lại vì đã hợp lệ). */
  const sync = (range: { fromDate: string; toDate: string }) => {
    setDraftFrom(range.fromDate);
    setDraftTo(range.toDate);
    setApplied(range);
    setError(null);
  };

  return {
    draftFrom,
    draftTo,
    applied,
    error,
    setDraftFrom: (v: string) => {
      setDraftFrom(v);
      setError(null);
    },
    setDraftTo: (v: string) => {
      setDraftTo(v);
      setError(null);
    },
    clearError: () => setError(null),
    apply,
    sync,
  };
}

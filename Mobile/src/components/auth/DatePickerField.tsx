import React, { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { AlertCircle, Calendar, X } from "lucide-react-native";

export interface DatePickerFieldProps {
  label: string;
  value: string; // ISO yyyy-MM-dd
  onChange: (isoDate: string) => void;
  error?: string | null;
  required?: boolean;
  disabled?: boolean;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function DatePickerField({
  label,
  value,
  onChange,
  error,
  required = false,
  disabled = false,
}: DatePickerFieldProps) {
  const today = useMemo(() => new Date(), []);
  const maxYear = today.getFullYear() - 1;
  const minYear = 1920;

  const parseInitial = () => {
    if (value) {
      const [y, m, d] = value.split("-").map(Number);
      if (y && m && d) {
        return { year: y, month: m, day: d };
      }
    }
    return { year: 2000, month: 1, day: 1 };
  };

  const [visible, setVisible] = useState(false);
  const [draftYear, setDraftYear] = useState(() => parseInitial().year);
  const [draftMonth, setDraftMonth] = useState(() => parseInitial().month);
  const [draftDay, setDraftDay] = useState(() => parseInitial().day);

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = maxYear; y >= minYear; y--) {
      list.push(y);
    }
    return list;
  }, [maxYear]);

  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);

  const days = useMemo(() => {
    const count = getDaysInMonth(draftYear, draftMonth);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [draftYear, draftMonth]);

  const openPicker = () => {
    if (disabled) return;
    const initial = parseInitial();
    setDraftYear(initial.year);
    setDraftMonth(initial.month);
    setDraftDay(initial.day);
    setVisible(true);
  };

  const handleConfirm = () => {
    const maxDay = getDaysInMonth(draftYear, draftMonth);
    const clampedDay = Math.min(draftDay, maxDay);
    const mm = String(draftMonth).padStart(2, "0");
    const dd = String(clampedDay).padStart(2, "0");
    onChange(`${draftYear}-${mm}-${dd}`);
    setVisible(false);
  };

  const borderClass = error ? "border-danger" : "border-line";

  return (
    <View className="w-full gap-1.5">
      <Text className="text-sm font-medium text-ink">
        {label}
        {required ? <Text className="text-danger"> *</Text> : null}
      </Text>

      <Pressable
        onPress={openPicker}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-md border flex-row items-center justify-between ${borderClass} ${
          disabled ? "bg-surface-subtle opacity-60" : "bg-surface active:bg-surface-subtle"
        }`}
      >
        <Text
          className={`text-base ${value ? "text-ink" : "text-ink-3"}`}
          numberOfLines={1}
        >
          {value ? formatDisplayDate(value) : "Chọn ngày sinh"}
        </Text>
        <Calendar size={18} color="#5A5D68" strokeWidth={2} />
      </Pressable>

      {error ? (
        <View className="flex-row items-start gap-1.5 mt-0.5">
          <View className="mt-0.5">
            <AlertCircle size={14} color="#B91C1C" strokeWidth={2} />
          </View>
          <Text className="flex-1 text-xs text-danger leading-4">{error}</Text>
        </View>
      ) : null}

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-surface rounded-t-2xl border-t border-line p-4 pb-6">
            <View className="flex-row items-center justify-between pb-3 border-b border-line">
              <Text className="text-base font-bold text-ink">Chọn ngày sinh</Text>
              <Pressable
                onPress={() => setVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Đóng"
                className="w-9 h-9 items-center justify-center rounded-full active:bg-surface-subtle"
              >
                <X size={20} color="#5A5D68" />
              </Pressable>
            </View>

            <View className="flex-row gap-2 my-4 h-56">
              {/* Day Column */}
              <View className="flex-1 border border-line rounded-lg overflow-hidden bg-canvas">
                <Text className="text-xs font-semibold text-ink-2 text-center py-2 bg-surface-subtle border-b border-line">
                  Ngày
                </Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {days.map((d) => {
                    const selected = d === Math.min(draftDay, days.length);
                    return (
                      <Pressable
                        key={d}
                        onPress={() => setDraftDay(d)}
                        className={`py-2.5 items-center ${
                          selected ? "bg-brand" : ""
                        }`}
                      >
                        <Text
                          className={`text-sm font-medium ${
                            selected ? "text-ink-inverse font-bold" : "text-ink"
                          }`}
                        >
                          {String(d).padStart(2, "0")}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Month Column */}
              <View className="flex-1 border border-line rounded-lg overflow-hidden bg-canvas">
                <Text className="text-xs font-semibold text-ink-2 text-center py-2 bg-surface-subtle border-b border-line">
                  Tháng
                </Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {months.map((m) => {
                    const selected = m === draftMonth;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setDraftMonth(m)}
                        className={`py-2.5 items-center ${
                          selected ? "bg-brand" : ""
                        }`}
                      >
                        <Text
                          className={`text-sm font-medium ${
                            selected ? "text-ink-inverse font-bold" : "text-ink"
                          }`}
                        >
                          Tháng {m}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Year Column */}
              <View className="flex-1 border border-line rounded-lg overflow-hidden bg-canvas">
                <Text className="text-xs font-semibold text-ink-2 text-center py-2 bg-surface-subtle border-b border-line">
                  Năm
                </Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {years.map((y) => {
                    const selected = y === draftYear;
                    return (
                      <Pressable
                        key={y}
                        onPress={() => setDraftYear(y)}
                        className={`py-2.5 items-center ${
                          selected ? "bg-brand" : ""
                        }`}
                      >
                        <Text
                          className={`text-sm font-medium ${
                            selected ? "text-ink-inverse font-bold" : "text-ink"
                          }`}
                        >
                          {y}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </View>

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setVisible(false)}
                className="flex-1 min-h-[46px] rounded-md border border-line bg-surface items-center justify-center active:bg-surface-subtle"
              >
                <Text className="text-sm font-semibold text-ink">Hủy</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirm}
                className="flex-1 min-h-[46px] rounded-md bg-brand items-center justify-center active:bg-brand-hover"
              >
                <Text className="text-sm font-semibold text-ink-inverse">
                  Xác nhận
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

package com.thuongmaidientu.statusEnum;

import java.util.Arrays;
import java.util.stream.Collectors;

/** Mốc thời gian của trang tổng quan. Giá trị truyền lên API là {@link #getCode()}. */
public enum DashboardPeriod {
    TODAY("TODAY"),
    LAST_7_DAYS("7D"),
    LAST_30_DAYS("30D"),
    CUSTOM("CUSTOM");

    private final String code;

    DashboardPeriod(String code) {
        this.code = code;
    }

    public String getCode() {
        return code;
    }

    /** Không phân biệt hoa thường; null/rỗng trả về null để caller dùng giá trị mặc định. */
    public static DashboardPeriod parse(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String value = raw.trim();
        for (DashboardPeriod p : values()) {
            if (p.code.equalsIgnoreCase(value)) {
                return p;
            }
        }
        throw new IllegalArgumentException("period không hợp lệ: " + raw + " (chấp nhận: "
                + Arrays.stream(values()).map(DashboardPeriod::getCode).collect(Collectors.joining(", ")) + ")");
    }
}

package com.thuongmaidientu.statusEnum;

public enum TrendGroupBy {
    DAY,
    WEEK;

    /** null/rỗng -> DAY. */
    public static TrendGroupBy parse(String raw) {
        if (raw == null || raw.isBlank()) {
            return DAY;
        }
        try {
            return valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("groupBy không hợp lệ: " + raw + " (chấp nhận: DAY, WEEK)");
        }
    }
}

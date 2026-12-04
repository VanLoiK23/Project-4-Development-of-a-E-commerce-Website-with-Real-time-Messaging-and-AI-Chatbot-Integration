package com.thuongmaidientu.util;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.Date;

import com.thuongmaidientu.statusEnum.OrderTimeRange;

public final class DateRangeUtil {

    public static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private DateRangeUtil() {
    }

    public static Date[] resolve(OrderTimeRange range) {
        LocalDate today = LocalDate.now(VN_ZONE);
        LocalDate from;
        LocalDate to;
        switch (range) {
            case TODAY -> {
                from = today;
                to = today.plusDays(1);
            }
            case YESTERDAY -> {
                from = today.minusDays(1);
                to = today;
            }
            case THIS_WEEK -> {
                from = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
                to = from.plusWeeks(1);
            }
            case THIS_MONTH -> {
                from = today.withDayOfMonth(1);
                to = from.plusMonths(1);
            }
            default -> throw new IllegalArgumentException("timeRange không hợp lệ");
        }
        return new Date[] { toDate(from), toDate(to) };
    }

    private static Date toDate(LocalDate d) {
        return Date.from(d.atStartOfDay(VN_ZONE).toInstant());
    }
}
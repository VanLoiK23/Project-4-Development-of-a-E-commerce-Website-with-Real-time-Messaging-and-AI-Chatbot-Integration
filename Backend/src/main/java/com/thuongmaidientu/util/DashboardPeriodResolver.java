package com.thuongmaidientu.util;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.thuongmaidientu.statusEnum.DashboardPeriod;

@Component
public class DashboardPeriodResolver {

    public static final int MAX_CUSTOM_DAYS = 366;

    public record DateRange(DashboardPeriod period, LocalDate from, LocalDate to) {

        public LocalDateTime start() {
            return from.atStartOfDay();
        }

        /**
         * Mốc loại trừ: 00:00 của ngày kế tiếp {@code to}, dùng với điều kiện
         * {@code thoigian < end}.
         */
        public LocalDateTime endExclusive() {
            return to.plusDays(1).atStartOfDay();
        }

        public long days() {
            return ChronoUnit.DAYS.between(from, to) + 1;
        }

        /** Kỳ liền trước, cùng độ dài. */
        public DateRange previous() {
            LocalDate prevTo = from.minusDays(1);
            return new DateRange(period, prevTo.minusDays(days() - 1), prevTo);
        }
    }

    private final Clock clock;

    @Autowired
    public DashboardPeriodResolver(@Value("${app.dashboard.zone:Asia/Ho_Chi_Minh}") String zoneId) {
        this(Clock.system(ZoneId.of(zoneId)));
    }

    public DashboardPeriodResolver(Clock clock) {
        this.clock = clock;
    }

    public LocalDate today() {
        return LocalDate.now(clock);
    }

    public DateRange resolve(String rawPeriod, LocalDate fromDate, LocalDate toDate, Set<DashboardPeriod> allowed,
            DashboardPeriod defaultPeriod) {
        DashboardPeriod period = DashboardPeriod.parse(rawPeriod);
        if (period == null) {
            period = defaultPeriod;
        }
        if (!allowed.contains(period)) {
            throw new IllegalArgumentException("period " + period.getCode() + " không được hỗ trợ cho thống kê này");
        }

        LocalDate today = today();
        return switch (period) {
            case TODAY -> new DateRange(period, today, today);
            case LAST_7_DAYS -> new DateRange(period, today.minusDays(6), today);
            case LAST_30_DAYS -> new DateRange(period, today.minusDays(29), today);
            case CUSTOM -> custom(fromDate, toDate);
        };
    }

    private DateRange custom(LocalDate from, LocalDate to) {
        if (from == null || to == null) {
            throw new IllegalArgumentException("period=CUSTOM cần có đủ fromDate và toDate (yyyy-MM-dd)");
        }
        if (from.isAfter(to)) {
            throw new IllegalArgumentException("fromDate không được sau toDate");
        }
        if (ChronoUnit.DAYS.between(from, to) + 1 > MAX_CUSTOM_DAYS) {
            throw new IllegalArgumentException("Khoảng thời gian tối đa " + MAX_CUSTOM_DAYS + " ngày");
        }
        return new DateRange(DashboardPeriod.CUSTOM, from, to);
    }
}

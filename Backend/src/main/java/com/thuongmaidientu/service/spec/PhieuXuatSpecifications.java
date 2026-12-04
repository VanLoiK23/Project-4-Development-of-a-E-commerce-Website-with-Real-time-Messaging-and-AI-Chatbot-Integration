package com.thuongmaidientu.service.spec;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

import org.springframework.data.jpa.domain.Specification;

import com.thuongmaidientu.dto.request.OrderFilter;
import com.thuongmaidientu.entity.PhieuXuatEntity;

import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;

public final class PhieuXuatSpecifications {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private PhieuXuatSpecifications() {
    }


    public static Specification<PhieuXuatEntity> byFilter(OrderFilter f, String save) {
        return (root, rawQuery, cb) -> {
            CriteriaQuery<?> query = Objects.requireNonNull(rawQuery, "CriteriaQuery is required");
            boolean isCountQuery = Long.class.equals(query.getResultType());
            if (!isCountQuery) {
                root.fetch("khachHangMua", JoinType.LEFT);
            }

            List<Predicate> ps = new ArrayList<>();
            ps.add(cb.equal(root.get("save"), save));

            if (f.getStatus() != null) {
                ps.add(cb.equal(root.get("status"), f.getStatus()));
            }

            if (f.getCodeCart() != null && !f.getCodeCart().isBlank()) {
                String kw = "%" + escapeLike(f.getCodeCart().trim().toLowerCase(Locale.ROOT)) + "%";
                ps.add(cb.like(cb.lower(root.get("codeCart")), kw, '\\'));
            }

            if (f.getTimeRange() != null) {
                LocalDate today = LocalDate.now(VN_ZONE);
                LocalDate from;
                LocalDate to; 
                switch (f.getTimeRange()) {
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
                ps.add(cb.greaterThanOrEqualTo(root.<Date>get("thoiGian"), toDate(from)));
                ps.add(cb.lessThan(root.<Date>get("thoiGian"), toDate(to)));
            }

            return cb.and(ps.toArray(new Predicate[0]));
        };
    }

    private static Date toDate(LocalDate d) {
        return Date.from(d.atStartOfDay(VN_ZONE).toInstant());
    }

    private static String escapeLike(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}

package com.thuongmaidientu.service.spec;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Objects;

import org.springframework.data.jpa.domain.Specification;

import com.thuongmaidientu.dto.request.ImportReceiptFilter;
import com.thuongmaidientu.entity.PhieuNhapEntity;
import com.thuongmaidientu.util.DateRangeUtil;

import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;

public final class PhieuNhapSpecifications {

    private PhieuNhapSpecifications() {
    }

    public static Specification<PhieuNhapEntity> byFilter(ImportReceiptFilter f, boolean archived) {
        return (root, rawQuery, cb) -> {
            CriteriaQuery<?> query = Objects.requireNonNull(rawQuery, "CriteriaQuery is required");
            if (!Long.class.equals(query.getResultType())) {
                root.fetch("nhaCungCap", JoinType.LEFT);
                root.fetch("nguoiTaoPhieu", JoinType.LEFT);
            }

            List<Predicate> ps = new ArrayList<>();
            if (archived) {
                ps.add(cb.equal(root.get("save"), "disable"));
            } else {
                ps.add(cb.or(cb.equal(root.get("save"), "active"), cb.isNull(root.get("save"))));
            }

            if (f.getTimeRange() != null) {
                Date[] r = DateRangeUtil.resolve(f.getTimeRange());
                ps.add(cb.greaterThanOrEqualTo(root.<Date>get("thoiGian"), r[0]));
                ps.add(cb.lessThan(root.<Date>get("thoiGian"), r[1]));
            }
            return cb.and(ps.toArray(new Predicate[0]));
        };
    }
}
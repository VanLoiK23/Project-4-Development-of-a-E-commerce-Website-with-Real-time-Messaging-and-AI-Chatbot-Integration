package com.thuongmaidientu.service.spec;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

import org.springframework.data.jpa.domain.Specification;

import com.thuongmaidientu.dto.request.ProductFilter;
import com.thuongmaidientu.entity.CategoryEntity;
import com.thuongmaidientu.entity.ProductEntity;
import com.thuongmaidientu.entity.ProductVariantEntity;

import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;

public final class ProductManagementSpecifications {

    public static final String TRASH_ACTIVE = "active";
    public static final String TRASH_DISABLE = "disable";
    public static final String TRASH_ALL = "all";

    private ProductManagementSpecifications() {
    }

    public static Specification<ProductEntity> byFilter(ProductFilter f) {
        return (root, rawQuery, cb) -> {
            CriteriaQuery<?> query = Objects.requireNonNull(rawQuery, "CriteriaQuery is required");
            boolean isCountQuery = Long.class.equals(query.getResultType());
            List<Predicate> ps = new ArrayList<>();

            // Nạp sẵn các quan hệ N-1 để tránh N+1 khi map ra response
            if (!isCountQuery) {
                root.fetch("thuongHieu", JoinType.LEFT);
                root.fetch("xuatXu", JoinType.LEFT);
                root.fetch("khuVucKho", JoinType.LEFT);
            }

            String trash = f.getTrash() == null ? TRASH_ACTIVE : f.getTrash().trim().toLowerCase(Locale.ROOT);
            if (!TRASH_ALL.equals(trash)) {
                ps.add(cb.equal(root.get("trash"), TRASH_DISABLE.equals(trash) ? TRASH_DISABLE : TRASH_ACTIVE));
            }

            if (f.getStatus() != null) {
                ps.add(cb.equal(root.get("status"), f.getStatus()));
            }

            if (f.getKeyword() != null && !f.getKeyword().isBlank()) {
                String kw = "%" + escapeLike(f.getKeyword().trim().toLowerCase(Locale.ROOT)) + "%";
                Join<ProductEntity, CategoryEntity> brand = root.join("thuongHieu", JoinType.LEFT);
                ps.add(cb.or(
                        cb.like(cb.lower(root.<String>get("tenSanPham")), kw, '\\'),
                        cb.like(cb.lower(brand.<String>get("tenThuongHieu")), kw, '\\')));
            }

            if (f.getInStock() != null) {
                Subquery<Integer> sq = query.subquery(Integer.class);
                Root<ProductVariantEntity> v = sq.from(ProductVariantEntity.class);
                sq.select(cb.literal(1)).where(
                        cb.equal(v.get("sanPham").get("id"), root.get("id")),
                        cb.greaterThan(v.<Integer>get("soLuongTon"), 0));
                ps.add(Boolean.TRUE.equals(f.getInStock()) ? cb.exists(sq) : cb.not(cb.exists(sq)));
            }

            return cb.and(ps.toArray(new Predicate[0]));
        };
    }

    private static String escapeLike(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}

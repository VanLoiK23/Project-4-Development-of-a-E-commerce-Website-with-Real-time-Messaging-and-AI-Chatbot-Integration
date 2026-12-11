package com.thuongmaidientu.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import com.thuongmaidientu.entity.PhieuXuatEntity;

public interface DashboardRepository extends Repository<PhieuXuatEntity, Integer> {

    /** Đơn đã sẵn sàng về thanh toán: chưa FAILED và (COD hoặc đã thanh toán online). */
    String PAYMENT_READY = "(COALESCE(px.status_payment, 'PENDING') <> 'FAILED' "
            + "AND (px.payment IS NULL OR px.payment = '' OR UPPER(px.payment) = 'COD' "
            + "OR px.status_payment = 'COMPLETED'))";

    /**
     * "Đơn có hiệu lực" - nền của doanh thu, số đơn, lợi nhuận, top sản phẩm: chưa lưu trữ, đang ở các trạng thái
     * 0..4 (loại đơn hủy -1/-3 và đang chờ duyệt hủy -2) và không phải đơn online chưa/không thanh toán.
     */
    String EFFECTIVE_ORDER = "px.save = 'active' AND px.status IN (0, 1, 2, 3, 4) AND " + PAYMENT_READY;

    String IN_RANGE = "px.thoigian >= :start AND px.thoigian < :end";

    // ===== KPI =====

    /** [số đơn, doanh thu thuần] */
    @Query(value = "SELECT COUNT(*), COALESCE(SUM(px.tongtien - COALESCE(px.fee_transport, 0)), 0) "
            + "FROM phieuxuat px WHERE " + EFFECTIVE_ORDER + " AND " + IN_RANGE, nativeQuery = true)
    List<Object[]> sumOrders(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    /** Giá vốn = Σ số lượng x giá nhập hiện tại của phiên bản (ước tính vì giá nhập không lưu theo thời điểm bán). */
    @Query(value = "SELECT COALESCE(SUM(CAST(ct.soluong AS BIGINT) * COALESCE(pb.gianhap, 0)), 0) "
            + "FROM chitietphieuxuat ct "
            + "JOIN phieuxuat px ON px.maphieuxuat = ct.maphieuxuat "
            + "JOIN phienbansanpham pb ON pb.maphienbansp = ct.maphienbansp "
            + "WHERE " + EFFECTIVE_ORDER + " AND " + IN_RANGE, nativeQuery = true)
    BigDecimal costOfGoods(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    /** [điểm trung bình, số đánh giá] của đánh giá hợp lệ, tính theo ngày đánh giá. */
    @Query(value = "SELECT AVG(c.rate), COUNT(*) FROM comment_and_rate c "
            + "WHERE COALESCE(c.is_valid, TRUE) = TRUE AND c.ngay_danhgia BETWEEN :from AND :to", nativeQuery = true)
    List<Object[]> reviewStats(@Param("from") LocalDate from, @Param("to") LocalDate to);

    // ===== Alerts =====

    @Query(value = "SELECT COUNT(*) FROM phieuxuat px WHERE px.save = 'active' AND px.status = 0 AND "
            + PAYMENT_READY, nativeQuery = true)
    long countPendingConfirmation();

    @Query(value = "SELECT COUNT(*) FROM phieuxuat px WHERE px.save = 'active' AND px.status = -2",
            nativeQuery = true)
    long countCancelRequests();

    @Query(value = "SELECT COUNT(*) FROM phienbansanpham pb JOIN sanpham sp ON sp.masp = pb.masp "
            + "WHERE sp.trash = 'active' AND sp.status = 1 AND COALESCE(pb.soluongton, 0) <= :threshold",
            nativeQuery = true)
    long countLowStockVariants(@Param("threshold") int threshold);

    @Query(value = "SELECT COUNT(*) FROM comment_and_rate c "
            + "WHERE COALESCE(c.is_valid, TRUE) = TRUE AND c.feeback = :unreplied", nativeQuery = true)
    long countUnrepliedReviews(@Param("unreplied") int unrepliedDbValue);

    // ===== Revenue trend =====

    /** [yyyy-MM-dd, số đơn, doanh thu thuần] theo ngày, chỉ đơn có hiệu lực. */
    @Query(value = "SELECT to_char(px.thoigian, 'YYYY-MM-DD'), COUNT(*), "
            + "COALESCE(SUM(px.tongtien - COALESCE(px.fee_transport, 0)), 0) "
            + "FROM phieuxuat px WHERE " + EFFECTIVE_ORDER + " AND " + IN_RANGE
            + " GROUP BY to_char(px.thoigian, 'YYYY-MM-DD') ORDER BY 1", nativeQuery = true)
    List<Object[]> revenueByDay(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    /** [nhóm, số đơn] với nhóm = completed | shipping | cancelled | other, trên mọi đơn đặt chưa lưu trữ. */
    @Query(value = "SELECT CASE "
            + "WHEN px.status IN (-1, -3) OR px.status_payment = 'FAILED' THEN 'cancelled' "
            + "WHEN px.status = 4 THEN 'completed' "
            + "WHEN px.status IN (2, 3) THEN 'shipping' "
            + "ELSE 'other' END, COUNT(*) "
            + "FROM phieuxuat px WHERE px.save = 'active' AND " + IN_RANGE
            + " GROUP BY 1", nativeQuery = true)
    List<Object[]> countOrdersByStatusGroup(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    // ===== ABSA =====

    /** [khía cạnh, số tích cực, số trung lập, số tiêu cực]; s trong JSON: 3 = POSITIVE, 2 = NEUTRAL, 1 = NEGATIVE. */
    @Query(value = "SELECT UPPER(a.elem ->> 'a') AS aspect, "
            + "COUNT(*) FILTER (WHERE a.elem ->> 's' = '3'), "
            + "COUNT(*) FILTER (WHERE a.elem ->> 's' = '2'), "
            + "COUNT(*) FILTER (WHERE a.elem ->> 's' = '1') "
            + "FROM comment_and_rate c "
            + "CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(c.absa_aspects) = 'array' "
            + "THEN c.absa_aspects ELSE '[]'::jsonb END) AS a(elem) "
            + "WHERE COALESCE(c.is_valid, TRUE) = TRUE AND c.ngay_danhgia BETWEEN :from AND :to "
            + "AND a.elem ->> 'a' IS NOT NULL AND a.elem ->> 's' IN ('1', '2', '3') "
            + "GROUP BY UPPER(a.elem ->> 'a')", nativeQuery = true)
    List<Object[]> aspectSentimentCounts(@Param("from") LocalDate from, @Param("to") LocalDate to);

    // ===== Top products =====

    /** [id, tên, ảnh đầu tiên, số bán, doanh thu, tồn kho hiện tại]. */
    @Query(value = "SELECT sp.masp, sp.tensp, split_part(COALESCE(sp.hinhanh, ''), ',', 1), "
            + "SUM(ct.soluong), SUM(CAST(ct.soluong AS BIGINT) * ct.dongia), "
            + "(SELECT COALESCE(SUM(v.soluongton), 0) FROM phienbansanpham v WHERE v.masp = sp.masp) "
            + "FROM chitietphieuxuat ct "
            + "JOIN phieuxuat px ON px.maphieuxuat = ct.maphieuxuat "
            + "JOIN phienbansanpham pb ON pb.maphienbansp = ct.maphienbansp "
            + "JOIN sanpham sp ON sp.masp = pb.masp "
            + "WHERE " + EFFECTIVE_ORDER + " AND " + IN_RANGE
            + " GROUP BY sp.masp, sp.tensp, sp.hinhanh "
            + "ORDER BY SUM(ct.soluong) DESC, SUM(CAST(ct.soluong AS BIGINT) * ct.dongia) DESC, sp.masp ASC "
            + "LIMIT :limit", nativeQuery = true)
    List<Object[]> topProducts(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
            @Param("limit") int limit);

    // ===== Recent orders =====

    /** [id, code_cart, họ tên khách, status, payment, status_payment, tổng tiền, thời gian đặt]. */
    @Query(value = "SELECT px.maphieuxuat, px.code_cart, kh.hoten, px.status, px.payment, px.status_payment, "
            + "px.tongtien, px.thoigian "
            + "FROM phieuxuat px LEFT JOIN khachhang kh ON kh.makh = px.makh "
            + "WHERE px.save = 'active' "
            + "ORDER BY px.thoigian DESC, px.maphieuxuat DESC LIMIT :limit", nativeQuery = true)
    List<Object[]> recentOrders(@Param("limit") int limit);
}

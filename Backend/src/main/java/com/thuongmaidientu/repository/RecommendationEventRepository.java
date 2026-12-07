package com.thuongmaidientu.repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.thuongmaidientu.entity.RecommendationEventEntity;

public interface RecommendationEventRepository extends JpaRepository<RecommendationEventEntity, Long> {

        Optional<RecommendationEventEntity> findFirstByRequestIdAndProduct_IdAndEventOrderByTsAsc(
                        String requestId, Integer idSp, String event);

        boolean existsByRequestIdAndProduct_IdAndEvent(String requestId, Integer idSp, String event);

        List<RecommendationEventEntity> findTop30ByUser_MaKhachHangAndEventInOrderByTsDesc(
                        Integer customerId, Collection<String> events);

        List<RecommendationEventEntity> findTop30BySessionIdAndEventInOrderByTsDesc(
                        String sessionId, Collection<String> events);

        boolean existsByUser_MaKhachHangAndProduct_IdAndEventAndTsAfter(
                        Integer maKhachHang, Integer productId, String event, Instant cutoff);

        boolean existsByUser_MaKhachHangAndProduct_IdAndEventAndRequestIdIsNullAndTsAfter(
                        Integer maKhachHang, Integer productId, String event, Instant cutoff);

        Optional<RecommendationEventEntity> findFirstByUser_MaKhachHangAndProduct_IdAndEventAndTsAfterOrderByTsDesc(
                        Integer maKhachHang, Integer productId, String event, Instant cutoff);

        Optional<RecommendationEventEntity> findFirstByUser_MaKhachHangAndEventOrderByTsDesc(
                        Integer customerId, String event);

        Optional<RecommendationEventEntity> findFirstBySessionIdAndEventOrderByTsDesc(
                        String sessionId, String event);

        @Query("""
                        SELECT e.product.id
                        FROM RecommendationEventEntity e
                        WHERE e.requestId = :requestId
                          AND e.event = 'impression'
                        ORDER BY e.position ASC, e.id ASC
                        """)
        List<Integer> findImpressionProductIdsByRequestId(@Param("requestId") String requestId);

        Optional<RecommendationEventEntity> findFirstByUser_MaKhachHangAndEventInOrderByTsDesc(
                        Integer customerId, Collection<String> events);

        Optional<RecommendationEventEntity> findFirstBySessionIdAndEventInOrderByTsDesc(
                        String sessionId, Collection<String> events);
}

package com.thuongmaidientu.entity;

import java.time.Instant;
import java.util.Date;
import java.util.Map;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Temporal;
import jakarta.persistence.TemporalType;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "rec_event", indexes = {
        @Index(name = "idx_rec_event_request_product", columnList = "request_id,id_sp,event"),
        @Index(name = "idx_rec_event_user_ts", columnList = "id_user,ts"),
        @Index(name = "idx_rec_event_session_ts", columnList = "session_id,ts")
})
@Getter
@Setter
@NoArgsConstructor
public class RecommendationEventEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_user")
    private KhachHangEntity user;

    @Column(name = "session_id", length = 64)
    private String sessionId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_sp", nullable = false)
    private ProductEntity product;

    @Column(name = "event", length = 24, nullable = false)
    private String event;

    @Column(name = "position")
    private Integer position;

    @Column(name = "request_id", length = 36)
    private String requestId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "weights", columnDefinition = "jsonb")
    private Map<String, Double> weights;

    @Column(name = "cfg", length = 64)
    private String cfg;

    @CreationTimestamp
    @Column(name = "ts", nullable = false, updatable = false)
    private Instant ts;
}

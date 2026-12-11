package com.thuongmaidientu.dto.response;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CommentProductResponse {
    private Integer id;
    private String externalReviewId;
    private String content;
    private Double rate;
    private String img;
    private Integer hasMedia;
    private Integer helpfulCount;
    private String variantLabel;
    private String userHash;
    private Integer verified;
    private String source;
    private java.util.Date scrapedAt;
    private Object absaAspects;
    private Integer idUser;
    private Integer idSp;
    private Integer feedback;
    private String feedbackContent;
    private String nhanVien;
    private java.util.Date ngayPhanHoi;
    private Integer orderId;
    private java.util.Date ngayDanhGia;
    private Boolean isValid;
    private String invalidReason;
    private String absaModel;
    private java.util.Date absaAt;

    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String customerName;
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String customerEmail;
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String customerPhone;
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String productName;
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private List<AspectSentimentResponse> aspectSentiments;
}

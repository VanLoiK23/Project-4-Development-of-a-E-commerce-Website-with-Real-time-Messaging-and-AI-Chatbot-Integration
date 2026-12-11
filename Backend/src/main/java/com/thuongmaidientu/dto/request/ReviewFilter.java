package com.thuongmaidientu.dto.request;

import com.thuongmaidientu.statusEnum.ReviewReplyStatus;
import com.thuongmaidientu.statusEnum.ReviewSentiment;

import lombok.Data;

@Data
public class ReviewFilter {
    private String keyword;
    private Integer rating;
    private String aspect;
    private ReviewSentiment sentiment;
    private ReviewReplyStatus replyStatus;
    private Integer productId;
    private int page = 0;
    private int size = 10;
    private String sort = "ngayDanhGia,desc";
}

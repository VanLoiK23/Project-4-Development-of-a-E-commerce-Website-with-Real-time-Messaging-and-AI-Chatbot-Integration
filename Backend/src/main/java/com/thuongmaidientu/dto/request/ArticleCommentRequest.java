package com.thuongmaidientu.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ArticleCommentRequest {

	@NotBlank(message = "Nội dung bình luận không được để trống.")
	@Size(max = 255, message = "Bình luận không được vượt quá 255 ký tự.")
	private String content;

	@NotNull(message = "Vui lòng chọn số sao đánh giá.")
	@Min(value = 1, message = "Đánh giá phải từ 1 đến 5 sao.")
	@Max(value = 5, message = "Đánh giá phải từ 1 đến 5 sao.")
	private Integer rating;
}

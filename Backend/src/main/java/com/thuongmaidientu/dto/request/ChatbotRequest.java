package com.thuongmaidientu.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChatbotRequest(
		@NotBlank(message = "Vui lòng nhập câu hỏi.")
		@Size(max = 2000, message = "Câu hỏi không được vượt quá 2000 ký tự.")
		String query) {
}

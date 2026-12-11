package com.thuongmaidientu.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class ChatMessageRequest {
    /** Chỉ admin cần gửi (id khách hàng). Khách hàng gửi thì bị bỏ qua, tin luôn tới admin. */
    private String receiverId;
    private String content;
    /** text | image | file | sticker | call. Mặc định text. */
    private String type;
    /** Client tự sinh để khớp tin gửi đi với bản server trả về (có id, timestamp). */
    private String clientMessageId;
}
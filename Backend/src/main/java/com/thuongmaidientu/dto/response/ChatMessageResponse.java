package com.thuongmaidientu.dto.response;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonInclude;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ChatMessageResponse {
    private Long id;
    private String senderId;
    private String senderName;
    private String receiverId;
    private String content;
    private String type;
    private LocalDateTime timestamp;
    
    /** Chỉ có ở bản server gửi lại cho người gửi (dùng để xác nhận tin đã lưu). */
    private String clientMessageId;
}
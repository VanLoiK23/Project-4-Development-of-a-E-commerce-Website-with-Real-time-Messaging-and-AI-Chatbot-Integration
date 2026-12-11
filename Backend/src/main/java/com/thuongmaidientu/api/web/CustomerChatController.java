package com.thuongmaidientu.api.web;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.response.ChatMessageResponse;
import com.thuongmaidientu.service.ChatMessageService;

import lombok.RequiredArgsConstructor;

/**
 *Gửi/nhận tin realtime đi qua websocket {@code /ws/chat?token=<accessToken>};
 */
@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class CustomerChatController {

    private final ChatMessageService chatMessageService;

    @GetMapping("/history")
    public List<ChatMessageResponse> getHistory(Authentication authentication,
            @RequestParam(required = false) Long beforeId,
            @RequestParam(defaultValue = "50") int limit) {
        return chatMessageService.getMyHistory(authentication.getName(), beforeId, limit);
    }
}

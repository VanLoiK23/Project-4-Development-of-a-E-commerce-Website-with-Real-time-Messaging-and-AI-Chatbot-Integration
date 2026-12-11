package com.thuongmaidientu.api.admin;

import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.thuongmaidientu.dto.response.ChatConversationResponse;
import com.thuongmaidientu.dto.response.ChatMessageResponse;
import com.thuongmaidientu.service.ChatMessageService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/chat")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminChatController {

    private final ChatMessageService chatMessageService;

    @GetMapping("/conversations")
    public List<ChatConversationResponse> getConversations(@RequestParam(defaultValue = "100") int limit) {
        return chatMessageService.getConversations(limit);
    }

    @GetMapping("/conversations/{clientId}/messages")
    public List<ChatMessageResponse> getMessages(@PathVariable String clientId,
            @RequestParam(required = false) Long beforeId,
            @RequestParam(defaultValue = "50") int limit) {
        return chatMessageService.getConversationMessages(clientId, beforeId, limit);
    }

    @DeleteMapping("/conversations/{clientId}")
    public ResponseEntity<Void> deleteConversation(@PathVariable String clientId) {
        chatMessageService.deleteConversation(clientId);
        return ResponseEntity.noContent().build();
    }
}

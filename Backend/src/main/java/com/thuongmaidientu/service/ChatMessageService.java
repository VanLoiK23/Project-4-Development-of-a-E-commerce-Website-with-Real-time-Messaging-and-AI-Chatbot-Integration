package com.thuongmaidientu.service;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import com.thuongmaidientu.dto.ChatPrincipal;
import com.thuongmaidientu.dto.request.ChatMessageRequest;
import com.thuongmaidientu.dto.response.ChatConversationResponse;
import com.thuongmaidientu.dto.response.ChatMessageResponse;

public interface ChatMessageService {

	ChatMessageResponse buildMessage(ChatPrincipal sender, ChatMessageRequest request);

	ChatMessageResponse save(ChatMessageResponse message);

	// Khách hàng 

	List<ChatMessageResponse> getMyHistory(String email, Long beforeId, int limit);

	// Admin

	List<ChatConversationResponse> getConversations(int limit);

	List<ChatMessageResponse> getConversationMessages(String clientId, Long beforeId, int limit);

	void deleteConversation(String clientId);

	Integer getQuantityClientChat();

}

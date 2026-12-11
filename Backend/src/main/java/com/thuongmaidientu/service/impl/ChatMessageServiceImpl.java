package com.thuongmaidientu.service.impl;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thuongmaidientu.dto.ChatPrincipal;
import com.thuongmaidientu.dto.request.ChatMessageRequest;
import com.thuongmaidientu.dto.response.ChatConversationResponse;
import com.thuongmaidientu.dto.response.ChatMessageResponse;
import com.thuongmaidientu.entity.ChatMessageEntity;
import com.thuongmaidientu.entity.UserEntity;
import com.thuongmaidientu.exception.ResourceNotFoundException;
import com.thuongmaidientu.handler.ChatHandler;
import com.thuongmaidientu.handler.ChatSessionRegistry;
import com.thuongmaidientu.mapper.ChatMessageMapper;
import com.thuongmaidientu.repository.ChatMessageRepository;
import com.thuongmaidientu.repository.UserRepository;
import com.thuongmaidientu.service.ChatMessageService;
import com.thuongmaidientu.service.CloudinaryService;
import com.thuongmaidientu.util.CloudinaryImageValidator;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ChatMessageServiceImpl implements ChatMessageService {

	private static final String ADMIN_ID = ChatHandler.ADMIN_ID;

	// file/sticker/call
	private static final Set<String> ALLOWED_TYPES = Set.of("text", "image");
	private static final int MAX_CONTENT_LENGTH = 2000;
	private static final int MAX_CLIENT_MESSAGE_ID_LENGTH = 64;
	private static final int DEFAULT_PAGE_SIZE = 50;
	private static final int MAX_PAGE_SIZE = 100;
	private static final int DEFAULT_CONVERSATIONS = 100;
	private static final int MAX_CONVERSATIONS = 200;

	private static final int MAX_IMAGE_BYTES = 1024 * 1024;
	private static final int MAX_IMAGE_CONTENT_LENGTH = 1_500_000;
	private static final Set<String> IMAGE_HEADERS = Set.of(
			"data:image/png;base64", "data:image/jpeg;base64",
			"data:image/gif;base64", "data:image/webp;base64");

	private final ChatMessageRepository chatMessageRepository;
	private final ChatMessageMapper chatMessageMapper;
	private final UserRepository userRepository;
	private final ChatSessionRegistry sessionRegistry;

	private boolean isValidImageDataUri(String content) {
		int comma = content.indexOf(',');
		if (comma < 0 || comma > 30
				|| !IMAGE_HEADERS.contains(content.substring(0, comma).toLowerCase(Locale.ROOT))) {
			return false;
		}
		try {
			byte[] bytes = Base64.getDecoder().decode(content.substring(comma + 1));
			return bytes.length <= MAX_IMAGE_BYTES && CloudinaryImageValidator.isSupportedImage(bytes);
		} catch (IllegalArgumentException e) { // base64 sai định dạng
			return false;
		}
	}

	@Override
	public ChatMessageResponse buildMessage(ChatPrincipal sender, ChatMessageRequest request) {
		String type = request.getType() == null || request.getType().isBlank() ? "text"
				: request.getType().trim().toLowerCase(Locale.ROOT);
		if (!ALLOWED_TYPES.contains(type)) {
			throw new IllegalArgumentException("Loại tin nhắn không được hỗ trợ");
		}

		String content = request.getContent() == null ? "" : request.getContent().trim();
		if (content.isEmpty()) {
			throw new IllegalArgumentException("Nội dung tin nhắn không được để trống");
		}
		boolean image = "image".equals(type);
		if (content.length() > (image ? MAX_IMAGE_CONTENT_LENGTH : MAX_CONTENT_LENGTH)) {
			throw new IllegalArgumentException(image ? "Ảnh quá lớn (tối đa 1MB)"
					: "Tin nhắn quá dài (tối đa " + MAX_CONTENT_LENGTH + " ký tự)");
		}
		if (image && !isValidImageDataUri(content)) {
			throw new IllegalArgumentException("Ảnh không hợp lệ (chỉ nhận PNG, JPEG, GIF, WEBP)");
		}

		String clientMessageId = request.getClientMessageId();
		if (clientMessageId != null && clientMessageId.length() > MAX_CLIENT_MESSAGE_ID_LENGTH) {
			throw new IllegalArgumentException("clientMessageId không hợp lệ");
		}

		return ChatMessageResponse.builder()
				.senderId(sender.chatId())
				.senderName(sender.displayName())
				.receiverId(resolveReceiver(sender, request))
				.content(content)
				.type(type)
				.timestamp(LocalDateTime.now())
				.build();
	}

	private String resolveReceiver(ChatPrincipal sender, ChatMessageRequest request) {
		if (!sender.admin()) {
			return ADMIN_ID;
		}
		String receiver = request.getReceiverId() == null ? "" : request.getReceiverId().trim();
		if (receiver.isEmpty()) {
			throw new IllegalArgumentException("Vui lòng chọn khách hàng cần nhắn");
		}
		if (ADMIN_ID.equals(receiver) || !receiver.matches("\\d{1,18}")) {
			throw new IllegalArgumentException("Mã khách hàng không hợp lệ");
		}
		return receiver;
	}

	@Override
	@Transactional
	public ChatMessageResponse save(ChatMessageResponse message) {
		ChatMessageEntity saved = chatMessageRepository.save(chatMessageMapper.toEntity(message));
		return chatMessageMapper.toResponse(saved);
	}

	@Override
	@Transactional(readOnly = true)
	public List<ChatMessageResponse> getMyHistory(String email, Long beforeId, int limit) {
		UserEntity user = userRepository.findByEmail(email)
				.orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản"));
		return fetchPage(String.valueOf(user.getId()), beforeId, limit);
	}

	@Override
	@Transactional(readOnly = true)
	public List<ChatConversationResponse> getConversations(int limit) {
		int size = limit <= 0 ? DEFAULT_CONVERSATIONS : Math.min(limit, MAX_CONVERSATIONS);
		List<ChatMessageEntity> lastMessages = chatMessageRepository
				.findLastMessageOfEachConversation(ADMIN_ID, PageRequest.of(0, size));

		Map<String, String> names = loadClientNames(lastMessages);

		List<ChatConversationResponse> result = new ArrayList<>(lastMessages.size());
		for (ChatMessageEntity last : lastMessages) {

			ChatMessageResponse lastMsg = chatMessageMapper.toResponse(last);
			if ("image".equals(lastMsg.getType())) {
				lastMsg.setContent("[Hình ảnh]");
			}

			String clientId = ADMIN_ID.equals(lastMsg.getSenderId()) ? lastMsg.getReceiverId() : lastMsg.getSenderId();
			String fallbackName = clientId.equals(lastMsg.getSenderId()) && lastMsg.getSenderName() != null
					? lastMsg.getSenderName()
					: clientId;
			result.add(ChatConversationResponse.builder()
					.clientId(clientId)
					.clientName(names.getOrDefault(clientId, fallbackName))
					.online(sessionRegistry.isOnline(clientId))
					.lastMessage(lastMsg)
					.build());
		}
		return result;
	}

	private Map<String, String> loadClientNames(List<ChatMessageEntity> lastMessages) {
		List<Long> ids = new ArrayList<>();
		for (ChatMessageEntity m : lastMessages) {
			String clientId = ADMIN_ID.equals(m.getSenderId()) ? m.getReceiverId() : m.getSenderId();
			if (clientId != null && clientId.matches("\\d{1,18}")) {
				ids.add(Long.valueOf(clientId));
			}
		}
		Map<String, String> names = new HashMap<>();
		if (!ids.isEmpty()) {
			for (UserEntity u : userRepository.findAllById(ids)) {
				names.put(String.valueOf(u.getId()), u.getName());
			}
		}
		return names;
	}

	@Override
	@Transactional(readOnly = true)
	public List<ChatMessageResponse> getConversationMessages(String clientId, Long beforeId, int limit) {
		String id = requireClientId(clientId);
		return fetchPage(id, beforeId, limit);
	}

	@Override
	@Transactional
	public void deleteConversation(String clientId) {
		chatMessageRepository.deleteClientMessages(requireClientId(clientId));
	}

	@Override
	@Transactional(readOnly = true)
	public Integer getQuantityClientChat() {
		return (int) chatMessageRepository.countUniqueSendersExcluding(ADMIN_ID);
	}

	private String requireClientId(String clientId) {
		String id = clientId == null ? "" : clientId.trim();
		if (id.isEmpty() || ADMIN_ID.equals(id) || !id.matches("[A-Za-z0-9_-]{1,100}")) {
			throw new IllegalArgumentException("Mã khách hàng không hợp lệ");
		}
		return id;
	}

	private List<ChatMessageResponse> fetchPage(String clientId, Long beforeId, int limit) {
		int size = limit <= 0 ? DEFAULT_PAGE_SIZE : Math.min(limit, MAX_PAGE_SIZE);
		Pageable page = PageRequest.of(0, size);
		List<ChatMessageEntity> rows = beforeId == null
				? chatMessageRepository.findLatest(clientId, ADMIN_ID, page)
				: chatMessageRepository.findBefore(clientId, ADMIN_ID, beforeId, page);

		List<ChatMessageResponse> messages = new ArrayList<>(chatMessageMapper.toResponses(rows));
		Collections.reverse(messages);
		return messages;
	}
}

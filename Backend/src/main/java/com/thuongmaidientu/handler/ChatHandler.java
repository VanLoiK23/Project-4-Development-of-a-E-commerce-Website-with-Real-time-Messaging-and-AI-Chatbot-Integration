package com.thuongmaidientu.handler;

import java.util.ArrayDeque;
import java.util.concurrent.RejectedExecutionException;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import com.thuongmaidientu.dto.ChatPrincipal;
import com.thuongmaidientu.dto.request.ChatMessageRequest;
import com.thuongmaidientu.dto.response.ChatErrorResponse;
import com.thuongmaidientu.dto.response.ChatMessageResponse;
import com.thuongmaidientu.service.ChatMessageService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@Slf4j
@Component
@RequiredArgsConstructor
public class ChatHandler extends TextWebSocketHandler {

    public static final String ADMIN_ID = "admin";
    public static final String PRINCIPAL_ATTR = "chatPrincipal";
    private static final String SESSION_ATTR = "chatSafeSession";
    private static final String RATE_ATTR = "chatRateWindow";

    private static final int SEND_TIME_LIMIT_MS = 10_000;
    private static final int SEND_BUFFER_LIMIT_BYTES = 8 * 1024 * 1024;

    private static final int MAX_PAYLOAD_CHARS = 1_600_000;
    // Khách: tối đa 20 tin / 10 giây / kết nối. Admin không bị giới hạn.
    private static final int RATE_MAX_MESSAGES = 20;
    private static final long RATE_WINDOW_MS = 10_000L;

    private static final int PERSIST_ATTEMPTS = 2;

    private final ChatSessionRegistry registry;
    private final ChatMessageDispatcher dispatcher;
    private final ChatMessageService chatMessageService;
    private final ObjectMapper objectMapper;

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        ChatPrincipal principal = principalOf(session);
        if (principal == null) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }
        WebSocketSession safe = new ConcurrentWebSocketSessionDecorator(session, SEND_TIME_LIMIT_MS,
                SEND_BUFFER_LIMIT_BYTES);
        session.getAttributes().put(SESSION_ATTR, safe);
        registry.register(principal.chatId(), safe);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        ChatPrincipal principal = principalOf(session);
        WebSocketSession origin = safeSessionOf(session);
        if (principal == null) {
            return;
        }

        String payload = message.getPayload();
        if ("ping".equals(payload)) {
            registry.sendTo(origin, "pong");
            return;
        }
        if (payload.length() > MAX_PAYLOAD_CHARS) {
            sendError(origin, null, "Tin nhắn quá dài");
            return;
        }
        if (!principal.admin() && isRateLimited(session)) {
            sendError(origin, null, "Bạn gửi tin quá nhanh, vui lòng thử lại sau giây lát");
            return;
        }

        ChatMessageRequest request;
        try {
            request = objectMapper.readValue(payload, ChatMessageRequest.class);
        } catch (JacksonException e) {
            sendError(origin, null, "Dữ liệu tin nhắn không hợp lệ");
            return;
        }
        if (request == null) {
            sendError(origin, null, "Dữ liệu tin nhắn không hợp lệ");
            return;
        }

        ChatMessageResponse built;
        try {
            built = chatMessageService.buildMessage(principal, request);
        } catch (IllegalArgumentException e) {
            sendError(origin, request.getClientMessageId(), e.getMessage());
            return;
        }

        String key = conversationKey(built);
        try {
            dispatcher.deliver(key, () -> deliver(key, built, request.getClientMessageId(), origin));
        } catch (RejectedExecutionException e) {
            sendError(origin, request.getClientMessageId(), "Hệ thống đang bận, vui lòng thử lại");
        }
    }

    private void deliver(String key, ChatMessageResponse message, String clientMessageId, WebSocketSession origin) {
        try {
            String json = objectMapper.writeValueAsString(message);
            registry.send(message.getReceiverId(), json);
            registry.send(message.getSenderId(), toJson(withClientId(message, clientMessageId)));
        } catch (Exception e) {
            log.error("Phat tin chat that bai (sender {}): {}", message.getSenderId(), e.getMessage(), e);
            sendError(origin, clientMessageId, "Không thể gửi tin nhắn, vui lòng thử lại");
            return;
        }

        try {
            dispatcher.persist(key, () -> persist(message, clientMessageId));
        } catch (RejectedExecutionException e) {
            log.error("Hang doi luu tin chat day, bo qua tin cua {}", message.getSenderId());
            notifyPersistFailure(message, clientMessageId);
        }
    }

    private void persist(ChatMessageResponse message, String clientMessageId) {
        for (int attempt = 1; attempt <= PERSIST_ATTEMPTS; attempt++) {
            try {
                ChatMessageResponse saved = chatMessageService.save(message);
                registry.send(saved.getSenderId(), toJson(withClientId(saved, clientMessageId)));
                return;
            } catch (Exception e) {
                log.error("Luu tin chat that bai (lan {}/{}, sender {}): {}", attempt, PERSIST_ATTEMPTS,
                        message.getSenderId(), e.getMessage(), e);
            }
        }
        notifyPersistFailure(message, clientMessageId);
    }

    private void notifyPersistFailure(ChatMessageResponse message, String clientMessageId) {
        ChatErrorResponse error = ChatErrorResponse.builder().clientMessageId(clientMessageId)
                .message("Tin nhắn đã gửi nhưng chưa được lưu lại, có thể mất khi tải lại trang").build();
        registry.send(message.getSenderId(), toJson(error));
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        log.debug("Loi transport websocket (session {}): {}", session.getId(), exception.getMessage());
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        ChatPrincipal principal = principalOf(session);
        if (principal != null) {
            registry.unregister(principal.chatId(), session);
        }
    }

    private String conversationKey(ChatMessageResponse message) {
        return ADMIN_ID.equals(message.getSenderId()) ? message.getReceiverId() : message.getSenderId();
    }

    private ChatMessageResponse withClientId(ChatMessageResponse message, String clientMessageId) {
        return clientMessageId == null ? message : message.toBuilder().clientMessageId(clientMessageId).build();
    }

    private String toJson(Object value) {
        return objectMapper.writeValueAsString(value);
    }

    @SuppressWarnings("unchecked")
    private boolean isRateLimited(WebSocketSession session) {
        ArrayDeque<Long> window = (ArrayDeque<Long>) session.getAttributes().computeIfAbsent(RATE_ATTR,
                k -> new ArrayDeque<Long>());
        long now = System.currentTimeMillis();
        while (!window.isEmpty() && now - window.peekFirst() > RATE_WINDOW_MS) {
            window.pollFirst();
        }
        if (window.size() >= RATE_MAX_MESSAGES) {
            return true;
        }
        window.addLast(now);
        return false;
    }

    private void sendError(WebSocketSession origin, String clientMessageId, String message) {
        ChatErrorResponse error = ChatErrorResponse.builder().clientMessageId(clientMessageId).message(message)
                .build();
        registry.sendTo(origin, toJson(error));
    }

    private ChatPrincipal principalOf(WebSocketSession session) {
        return (ChatPrincipal) session.getAttributes().get(PRINCIPAL_ATTR);
    }

    private WebSocketSession safeSessionOf(WebSocketSession session) {
        Object safe = session.getAttributes().get(SESSION_ATTR);
        return safe instanceof WebSocketSession s ? s : session;
    }
}

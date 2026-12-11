package com.thuongmaidientu.handler;

import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
public class ChatSessionRegistry {

    private final Map<String, Set<WebSocketSession>> sessions = new ConcurrentHashMap<>();

    public void register(String chatId, WebSocketSession session) {
        sessions.computeIfAbsent(chatId, k -> new CopyOnWriteArraySet<>()).add(session);
    }

    public void unregister(String chatId, WebSocketSession session) {
        sessions.computeIfPresent(chatId, (k, set) -> {
            set.removeIf(s -> s.getId().equals(session.getId()));
            return set.isEmpty() ? null : set;
        });
    }

    public boolean isOnline(String chatId) {
        Set<WebSocketSession> set = sessions.get(chatId);
        return set != null && set.stream().anyMatch(WebSocketSession::isOpen);
    }

    public void send(String chatId, String payload) {
        Set<WebSocketSession> set = sessions.get(chatId);
        if (set == null) {
            return;
        }
        for (WebSocketSession s : set) {
            sendTo(s, payload);
        }
    }

    public void sendTo(WebSocketSession session, String payload) {
        if (session == null || !session.isOpen()) {
            return;
        }
        try {
            session.sendMessage(new TextMessage(payload));
        } catch (Exception e) {
            log.warn("Gui websocket that bai (session {}): {}", session.getId(), e.getMessage());
        }
    }
}
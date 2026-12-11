package com.thuongmaidientu.handler;

import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;
import org.springframework.web.util.UriComponentsBuilder;

import com.thuongmaidientu.config.JwtProvider;
import com.thuongmaidientu.dto.ChatPrincipal;
import com.thuongmaidientu.entity.UserEntity;
import com.thuongmaidientu.repository.UserRepository;
import com.thuongmaidientu.statusEnum.AccountRole;
import com.thuongmaidientu.statusEnum.AccountStatus;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Xác thực lúc bắt tay: ws://host/ws/chat?token=<accessToken>.
 * Trình duyệt không gắn được header Authorization cho WebSocket nên dùng query param.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ChatHandshakeInterceptor implements HandshakeInterceptor {

    private final JwtProvider jwtProvider;
    private final UserRepository userRepository;

    @Override
    public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler wsHandler,
            Map<String, Object> attributes) {
        String token = UriComponentsBuilder.fromUri(request.getURI()).build().getQueryParams().getFirst("token");
        if (!StringUtils.hasText(token) || !jwtProvider.validateToken(token)) {
            response.setStatusCode(HttpStatus.UNAUTHORIZED);
            return false;
        }

        Optional<UserEntity> userOpt = userRepository.findByEmail(jwtProvider.getEmailFromToken(token));
        if (userOpt.isEmpty()) {
            response.setStatusCode(HttpStatus.UNAUTHORIZED);
            return false;
        }
        UserEntity user = userOpt.get();
        if (user.getStatus() != AccountStatus.ACTIVE || user.getDeletedAt() != null) {
            log.warn("Tai khoan {} bi khoa, tu choi ket noi chat", user.getEmail());
            response.setStatusCode(HttpStatus.FORBIDDEN);
            return false;
        }

        boolean admin = user.getRole() == AccountRole.ADMIN;
        String chatId = admin ? ChatHandler.ADMIN_ID : String.valueOf(user.getId());
        attributes.put(ChatHandler.PRINCIPAL_ATTR, new ChatPrincipal(chatId, user.getName(), admin));
        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler wsHandler,
            Exception exception) {
    }
}
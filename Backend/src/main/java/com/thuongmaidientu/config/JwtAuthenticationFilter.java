package com.thuongmaidientu.config;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import com.thuongmaidientu.dto.response.ErrorResponse;
import com.thuongmaidientu.entity.UserEntity;
import com.thuongmaidientu.repository.UserRepository;
import com.thuongmaidientu.statusEnum.AccountStatus;

import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tools.jackson.databind.ObjectMapper;

@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String HEADER_NAME = "Authorization";
    private static final String TOKEN_PREFIX = "Bearer ";

    private final JwtProvider jwtProvider;
    private final UserRepository userRepository;

    private final ObjectMapper objectMapper;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        try {
            String token = resolveToken(request);

            if (StringUtils.hasText(token) && !token.equals("undefined") && !token.equals("null")) {
                jwtProvider.validateToken(token); // ném ExpiredJwtException / JwtException nếu lỗi

                String email = jwtProvider.getEmailFromToken(token);

                if (SecurityContextHolder.getContext().getAuthentication() == null) {
                    Optional<UserEntity> userOpt = userRepository.findByEmail(email);

                    if (userOpt.isPresent()) {
                        UserEntity user = userOpt.get();

                        if (user.getStatus().equals(AccountStatus.ACTIVE)) {
                            List<SimpleGrantedAuthority> authorities = List
                                    .of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()));

                            UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                                    user.getEmail(),
                                    null,
                                    authorities);
                            authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                            SecurityContextHolder.getContext().setAuthentication(authentication);
                        } else {
                            log.warn("Tai khoan {} da bi khoa, tu choi xac thuc.", email);
                            writeUnauthorizedResponse(response, "Account is locked");
                            return;
                        }
                    }
                }
            }
        } catch (ExpiredJwtException ex) {
            log.warn("JWT het han: {}", ex.getMessage());
            writeUnauthorizedResponse(response, "JWT token has expired");
            return;
        } catch (JwtException | IllegalArgumentException ex) {
            log.warn("JWT khong hop le: {}", ex.getMessage());
            writeUnauthorizedResponse(response, "Invalid JWT token");
            return;
        } catch (Exception ex) {
            log.error("Khong the thiet lap xac thuc nguoi dung: {}", ex.getMessage());
            writeUnauthorizedResponse(response, "Authentication failed");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String resolveToken(HttpServletRequest request) {
        String bearerToken = request.getHeader(HEADER_NAME);
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith(TOKEN_PREFIX)) {
            return bearerToken.substring(TOKEN_PREFIX.length()); // just select substring after Bearer
        }
        return null;
    }

    private void writeUnauthorizedResponse(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setContentType("application/json;charset=UTF-8");

        ErrorResponse<String> errorResponse = ErrorResponse.<String>builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.UNAUTHORIZED.value())
                .error(HttpStatus.UNAUTHORIZED.getReasonPhrase())
                .message(message)
                .build();

        response.getWriter().write(objectMapper.writeValueAsString(errorResponse));
    }
}
package com.thuongmaidientu.config;

import java.io.IOException;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import com.thuongmaidientu.exception.AccountLockedException;
import com.thuongmaidientu.service.AuthService;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class OAuth2AuthenticationSuccessHandler implements AuthenticationSuccessHandler {

	private final AuthService authService;

	@Value("${app.oauth2.frontend-callback-url}")
	private String frontendCallbackUrl;

	@Override
	public void onAuthenticationSuccess(
			HttpServletRequest request,
			HttpServletResponse response,
			Authentication authentication) throws IOException, ServletException {
		try {
			if (!(authentication.getPrincipal() instanceof OidcUser googleUser)
					|| !Boolean.TRUE.equals(googleUser.getAttribute("email_verified"))) {
				redirectWithError(response, "google_email_unverified");
				return;
			}

			String code = authService.createGoogleLoginCode(
					googleUser.getEmail(),
					googleUser.getFullName());

			String redirectUrl = UriComponentsBuilder.fromUriString(frontendCallbackUrl)
					.queryParam("code", code)
					.build()
					.encode()
					.toUriString();
			response.sendRedirect(redirectUrl);
		} catch (AccountLockedException exception) {
			redirectWithError(response, "account_locked");
		} catch (IllegalArgumentException exception) {
			redirectWithError(response, "google_profile_invalid");
		} finally {
			HttpSession session = request.getSession(false);
			if (session != null) {
				session.invalidate();
			}
		}
	}

	private void redirectWithError(HttpServletResponse response, String error) throws IOException {
		String redirectUrl = UriComponentsBuilder.fromUriString(frontendCallbackUrl)
				.queryParam("error", error)
				.build()
				.encode()
				.toUriString();
		response.sendRedirect(redirectUrl);
	}
}

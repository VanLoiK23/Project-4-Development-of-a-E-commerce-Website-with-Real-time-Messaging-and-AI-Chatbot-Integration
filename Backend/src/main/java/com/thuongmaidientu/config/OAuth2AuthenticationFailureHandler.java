package com.thuongmaidientu.config;

import java.io.IOException;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@Component
public class OAuth2AuthenticationFailureHandler implements AuthenticationFailureHandler {

	@Value("${app.oauth2.frontend-callback-url}")
	private String frontendCallbackUrl;

	@Override
	public void onAuthenticationFailure(
			HttpServletRequest request,
			HttpServletResponse response,
			AuthenticationException exception) throws IOException, ServletException {
		String redirectUrl = UriComponentsBuilder.fromUriString(frontendCallbackUrl)
				.queryParam("error", "google_login_failed")
				.build()
				.encode()
				.toUriString();
		response.sendRedirect(redirectUrl);
		HttpSession session = request.getSession(false);
		if (session != null) {
			session.invalidate();
		}
	}
}

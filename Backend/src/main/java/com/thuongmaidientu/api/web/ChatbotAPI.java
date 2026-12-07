package com.thuongmaidientu.api.web;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.thuongmaidientu.dto.request.ChatbotRequest;
import com.thuongmaidientu.dto.response.ChatbotResponse;
import com.thuongmaidientu.service.ChatbotService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/chatbot")
@RequiredArgsConstructor
public class ChatbotAPI {
	private final ChatbotService chatbotService;

	@PostMapping("/chat")
	public ChatbotResponse chat(@Valid @RequestBody ChatbotRequest request) {
		return chatbotService.ask(request);
	}

	@ExceptionHandler(ResponseStatusException.class)
	public ResponseEntity<Map<String, String>> handleServiceError(ResponseStatusException exception) {
		return ResponseEntity.status(exception.getStatusCode())
				.body(Map.of("detail", exception.getReason()));
	}
}

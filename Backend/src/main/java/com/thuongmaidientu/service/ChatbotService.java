package com.thuongmaidientu.service;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import com.thuongmaidientu.dto.request.ChatbotRequest;
import com.thuongmaidientu.dto.response.ChatbotResponse;

@Service
public class ChatbotService {
	private final RestClient restClient;

	public ChatbotService(@Value("${app.rag.base-url:http://localhost:8000}") String ragBaseUrl) {
		HttpClient httpClient = HttpClient.newBuilder()
				.version(HttpClient.Version.HTTP_1_1)
				.connectTimeout(Duration.ofSeconds(10))
				.build();
		this.restClient = RestClient.builder()
				.requestFactory(new JdkClientHttpRequestFactory(httpClient))
				.baseUrl(ragBaseUrl.replaceAll("/+$", ""))
				.build();
	}

	public ChatbotResponse ask(ChatbotRequest request) {
		try {
			ChatbotResponse response = restClient.post()
					.uri("/chat")
					.contentType(MediaType.APPLICATION_JSON)
					.body(Map.of("query", request.query()))
					.retrieve()
					.body(ChatbotResponse.class);

			if (response == null || response.answer() == null || response.answer().isBlank()) {
				throw new ResponseStatusException(
						HttpStatus.BAD_GATEWAY,
						"Dịch vụ tư vấn AI trả về câu trả lời không hợp lệ.");
			}

			return response;
		} catch (RestClientResponseException exception) {
			throw new ResponseStatusException(
					HttpStatus.BAD_GATEWAY,
					"Dịch vụ tư vấn AI trả về HTTP " + exception.getStatusCode().value() + ".",
					exception);
		} catch (RestClientException exception) {
			throw new ResponseStatusException(
					HttpStatus.BAD_GATEWAY,
					"Dịch vụ tư vấn AI hiện không khả dụng.",
					exception);
		}
	}
}

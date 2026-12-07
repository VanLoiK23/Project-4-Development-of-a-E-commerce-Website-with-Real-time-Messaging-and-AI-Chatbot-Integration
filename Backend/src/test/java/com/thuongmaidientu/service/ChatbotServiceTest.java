package com.thuongmaidientu.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import com.sun.net.httpserver.HttpServer;
import com.thuongmaidientu.dto.request.ChatbotRequest;
import com.thuongmaidientu.dto.response.ChatbotResponse;

class ChatbotServiceTest {
	private HttpServer server;
	private final AtomicReference<String> receivedRequest = new AtomicReference<>();

	@BeforeEach
	void startServer() throws IOException {
		server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
		server.createContext("/chat", exchange -> {
			receivedRequest.set(new String(
					exchange.getRequestBody().readAllBytes(),
					StandardCharsets.UTF_8));
			byte[] response = """
					{"answer":"Có, tôi có thể giúp.","context":"Dữ liệu sản phẩm"}
					""".strip().getBytes(StandardCharsets.UTF_8);
			exchange.getResponseHeaders().set("Content-Type", "application/json");
			exchange.sendResponseHeaders(200, response.length);
			try (var responseBody = exchange.getResponseBody()) {
				responseBody.write(response);
			}
		});
		server.start();
	}

	@AfterEach
	void stopServer() {
		server.stop(0);
	}

	@Test
	void forwardsQuestionAndReturnsRagAnswer() {
		ChatbotService service = new ChatbotService(
				"http://127.0.0.1:" + server.getAddress().getPort());

		ChatbotResponse response = service.ask(new ChatbotRequest("Tư vấn điện thoại"));

		assertEquals("Có, tôi có thể giúp.", response.answer());
		assertEquals("Dữ liệu sản phẩm", response.context());
		assertTrue(receivedRequest.get().contains("\"query\":\"Tư vấn điện thoại\""));
	}
}

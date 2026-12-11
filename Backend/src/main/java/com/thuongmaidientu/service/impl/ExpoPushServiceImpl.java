package com.thuongmaidientu.service.impl;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import com.thuongmaidientu.service.ExpoPushService;

import lombok.RequiredArgsConstructor;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ExpoPushServiceImpl implements  ExpoPushService{

    private static final String EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
    private final RestTemplate restTemplate = new RestTemplate();

    @Override
    @Async // Chạy bất đồng bộ để không làm chậm API duyệt đơn của Admin
    public void sendNotification(
            String expoPushToken,
            String title,
            String body,
            String channelId,
            Map<String, Object> data) {
        if (expoPushToken == null || !expoPushToken.startsWith("ExponentPushToken[")) {
            return;
        }

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("Accept", "application/json");

            Map<String, Object> payload = new HashMap<>();
            payload.put("to", expoPushToken);
            payload.put("title", title);
            payload.put("body", body);
            payload.put("sound", "order_status.mp3");
            payload.put("priority", "high");
            payload.put("channelId", channelId);
            if (data != null) {
                payload.put("data", data);
            }

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(payload, headers);
            restTemplate.postForEntity(EXPO_PUSH_URL, request, String.class);
        } catch (Exception e) {
            System.err.println("[ExpoPush] Lỗi gửi thông báo: " + e.getMessage());
        }
    }
}
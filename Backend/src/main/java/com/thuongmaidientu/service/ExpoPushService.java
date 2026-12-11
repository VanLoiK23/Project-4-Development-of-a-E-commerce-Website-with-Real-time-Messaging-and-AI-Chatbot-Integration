package com.thuongmaidientu.service;

import java.util.Map;

public interface ExpoPushService {
    void sendNotification(
            String expoPushToken,
            String title,
            String body,
            String channelId,
            Map<String, Object> data);
}

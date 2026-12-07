package com.thuongmaidientu.config;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
public class RecommendationClientConfig {

    @Bean(name = "recRestClient")
    public RestClient recRestClient(
            @Value("${rec.service.url:http://localhost:8000}") String recServiceUrl,
            @Value("${rec.service.connect-timeout-ms:1500}") int connectTimeoutMs,
            @Value("${rec.service.read-timeout-ms:2500}") int readTimeoutMs) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofMillis(connectTimeoutMs));
        requestFactory.setReadTimeout(Duration.ofMillis(readTimeoutMs));

        return RestClient.builder()
                .baseUrl(recServiceUrl)
                .requestFactory(requestFactory)
                .build();
    }

    @Bean(name = "recFeatureConfig")
    public String recFeatureConfig(
            @Value("${rec.feature-config:smooth_tau0.6_cal}") String featureConfig) {
        return featureConfig;
    }
}
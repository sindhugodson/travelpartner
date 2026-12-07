package com.tripnest.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.io.InterruptedIOException;
import java.net.SocketTimeoutException;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@Service
@Slf4j
public class GeminiChatService {

    private static final String API_URL =
            "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent";
    private static final String DEFAULT_MODEL = "gemini-3.5-flash-lite";
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
    private static final Pattern GOOGLE_API_KEY =
            Pattern.compile("AIza[0-9A-Za-z_-]{20,}");
    private static final Pattern CREDENTIAL_ASSIGNMENT = Pattern.compile(
            "(?i)(api[ _-]?key|authorization|access[ _-]?token|password)(\\s*[:=]\\s*)([^\\s,;]+)");
    private static final Pattern BEARER_TOKEN =
            Pattern.compile("(?i)Bearer\\s+[A-Za-z0-9._~+/-]+=*");
    private static final int MAX_PROVIDER_DETAIL_LENGTH = 300;

    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    @Autowired
    public GeminiChatService(
            RestClient.Builder builder,
            @Value("${tripnest.ai.gemini.api-key:}") String apiKey,
            @Value("${tripnest.ai.gemini.model:gemini-3.5-flash-lite}") String model,
            @Value("${tripnest.ai.gemini.connect-timeout:5s}") Duration connectTimeout,
            @Value("${tripnest.ai.gemini.read-timeout:60s}") Duration readTimeout) {
        this(createRestClient(builder, connectTimeout, readTimeout), apiKey, model);
    }

    GeminiChatService(RestClient restClient, String apiKey, String model) {
        this.restClient = restClient;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null || model.isBlank() ? DEFAULT_MODEL : model.trim();
    }

    public String generate(
            String prompt, String systemInstruction, List<Map<String, String>> history) {
        if (apiKey.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Gemini is not configured on the server.");
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("systemInstruction", Map.of(
                "parts", List.of(Map.of("text", systemInstruction))));
        List<Map<String, Object>> contents = new ArrayList<>();
        if (history != null) {
            for (Map<String, String> message : history) {
                String role = "assistant".equals(message.get("role")) ? "model" : "user";
                contents.add(content(role, message.get("content")));
            }
        }
        contents.add(content("user", prompt));
        payload.put("contents", contents);
        payload.put("generationConfig", Map.of(
                "temperature", 0.65,
                "maxOutputTokens", 1024));

        try {
            Map<?, ?> result = restClient.post()
                    .uri(API_URL, model)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(Map.class);
            return extractContent(result);
        } catch (RestClientResponseException exception) {
            int status = exception.getStatusCode().value();
            String providerDetails = extractProviderErrorDetails(exception);
            log.warn("Gemini chat request failed with HTTP status {}{}", status,
                    providerDetails.isEmpty() ? "" : ": " + providerDetails);
            if (status == 408) {
                throw new ResponseStatusException(
                        HttpStatus.GATEWAY_TIMEOUT, "Gemini did not respond in time.");
            }
            if (status == 401 || status == 403 || status == 404 || status == 429 || status >= 500) {
                throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "Gemini is unavailable or the configured key/model was rejected.");
            }
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY, "Gemini rejected the chat request.");
        } catch (ResourceAccessException exception) {
            if (isTimeout(exception)) {
                log.warn("Gemini chat request timed out");
                throw new ResponseStatusException(
                        HttpStatus.GATEWAY_TIMEOUT, "Gemini did not respond in time.");
            }
            log.warn("Gemini chat service could not be reached");
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Gemini is currently unavailable.");
        } catch (RestClientException exception) {
            log.warn("Gemini chat response could not be processed");
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY, "Gemini returned an invalid response.");
        }
    }

    private static Map<String, Object> content(String role, String text) {
        return Map.of("role", role, "parts", List.of(Map.of("text", text)));
    }

    private static String extractContent(Map<?, ?> response) {
        if (response != null
                && response.get("candidates") instanceof List<?> candidates
                && !candidates.isEmpty()
                && candidates.get(0) instanceof Map<?, ?> candidate
                && candidate.get("content") instanceof Map<?, ?> content
                && content.get("parts") instanceof List<?> parts) {
            StringBuilder result = new StringBuilder();
            for (Object part : parts) {
                if (part instanceof Map<?, ?> partMap
                        && partMap.get("text") instanceof String text
                        && !text.isBlank()) {
                    if (!result.isEmpty()) {
                        result.append('\n');
                    }
                    result.append(text.trim());
                }
            }
            if (!result.isEmpty()) {
                return result.toString();
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                "Gemini returned an empty response.");
    }

    private static String extractProviderErrorDetails(RestClientResponseException exception) {
        try {
            JsonNode response = OBJECT_MAPPER.readTree(exception.getResponseBodyAsString());
            if (response == null) {
                return "";
            }
            JsonNode error = response.path("error");
            String status = error.path("status").asText();
            String message = error.path("message").asText();
            String details = String.join(": ",
                    List.of(status, message).stream().filter(value -> !value.isBlank()).toList());
            if (details.isBlank()) {
                return "";
            }
            String sanitized = GOOGLE_API_KEY.matcher(details).replaceAll("[REDACTED_API_KEY]");
            sanitized = CREDENTIAL_ASSIGNMENT.matcher(sanitized).replaceAll("$1$2[REDACTED]");
            sanitized = BEARER_TOKEN.matcher(sanitized).replaceAll("Bearer [REDACTED]");
            return sanitized.substring(0, Math.min(sanitized.length(), MAX_PROVIDER_DETAIL_LENGTH));
        } catch (JsonProcessingException exceptionParsingBody) {
            return "";
        }
    }

    private static boolean isTimeout(Throwable exception) {
        for (Throwable cause = exception; cause != null; cause = cause.getCause()) {
            if (cause instanceof SocketTimeoutException
                    || cause instanceof HttpTimeoutException
                    || cause instanceof InterruptedIOException) {
                return true;
            }
        }
        return false;
    }

    private static RestClient createRestClient(
            RestClient.Builder builder, Duration connectTimeout, Duration readTimeout) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(connectTimeout);
        requestFactory.setReadTimeout(readTimeout);
        return builder.requestFactory(requestFactory).build();
    }
}

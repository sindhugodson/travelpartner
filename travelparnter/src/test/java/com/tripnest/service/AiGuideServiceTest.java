package com.tripnest.service;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import com.tripnest.dto.AiGuideRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.net.ConnectException;
import java.net.SocketTimeoutException;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class AiGuideServiceTest {

    private static final String OLLAMA_ENDPOINT = "http://localhost:11434/api/chat";
    private static final String GEMINI_ENDPOINT =
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent";

    private MockRestServiceServer server;
    private MockRestServiceServer geminiServer;
    private AiGuideService service;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        RestClient.Builder geminiBuilder = RestClient.builder();
        geminiServer = MockRestServiceServer.bindTo(geminiBuilder).build();
        GeminiChatService geminiChatService =
                new GeminiChatService(geminiBuilder.build(), "test-api-key", "gemini-test");
        service = new AiGuideService(
                builder.build(), "http://localhost:11434/", "test-model", geminiChatService);
    }

    @Test
    void answerUsesGeminiAndSendsChronologicalHistoryAndContext() {
        geminiServer.expect(requestTo(GEMINI_ENDPOINT))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "test-api-key"))
                .andExpect(header("Content-Type", containsString("application/json")))
                .andExpect(jsonPath("$.systemInstruction.parts[0].text",
                        containsString("professional travel-planning assistant")))
                .andExpect(jsonPath("$.contents[0].role").value("user"))
                .andExpect(jsonPath("$.contents[0].parts[0].text").value("Plan three days in Paris"))
                .andExpect(jsonPath("$.contents[1].role").value("model"))
                .andExpect(jsonPath("$.contents[1].parts[0].text")
                        .value("I can build a day-by-day plan"))
                .andExpect(jsonPath("$.contents[2].parts[0].text", containsString("Paris trip")))
                .andExpect(jsonPath("$.generationConfig.temperature").value(0.65))
                .andExpect(jsonPath("$.generationConfig.maxOutputTokens").value(1024))
                .andRespond(withSuccess("""
                        {"candidates":[{"content":{"role":"model","parts":[{"text":"Visit the Louvre."},{"text":"Try local food."}]}}]}
                        """, MediaType.APPLICATION_JSON));

        AiGuideRequest request = new AiGuideRequest();
        request.setPrompt("What should I do?");
        request.setContext("Paris trip");
        request.setHistory(List.of(
                "USER: Plan three days in Paris",
                "ASSISTANT: I can build a day-by-day plan"));

        var response = service.answer(request);

        assertEquals("Visit the Louvre.\nTry local food.", response.getText());
        geminiServer.verify();
    }

    @Test
    void usesGemini35FlashLiteWhenModelIsNotConfigured() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiChatService defaultModelService =
                new GeminiChatService(builder.build(), "test-api-key", "");
        server.expect(requestTo(
                        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent"))
                .andRespond(withSuccess("""
                        {"candidates":[{"content":{"role":"model","parts":[{"text":"Welcome to TripNest."}]}}]}
                        """, MediaType.APPLICATION_JSON));

        assertEquals("Welcome to TripNest.",
                defaultModelService.generate("Say hello", "Travel assistant", List.of()));
        server.verify();
    }

    @Test
    void answerReportsConnectionFailuresWithoutReturningFallbackContent() {
        geminiServer.expect(requestTo(GEMINI_ENDPOINT))
                .andRespond(withException(new ConnectException("Connection refused")));
        AiGuideRequest request = new AiGuideRequest();
        request.setPrompt("Plan my trip");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.answer(request));

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatusCode());
        geminiServer.verify();
    }

    @Test
    void answerReportsUnavailableModelWithoutReturningFallbackContent() {
        String fakeApiKey = "AIzaSyDUMMY0123456789ABCDEFGHIJK";
        Logger logger = (Logger) LoggerFactory.getLogger(GeminiChatService.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        logger.addAppender(appender);
        geminiServer.expect(requestTo(GEMINI_ENDPOINT))
                .andRespond(withStatus(HttpStatus.NOT_FOUND).body("""
                        {"error":{"code":404,"status":"NOT_FOUND","message":"This model models/gemini-2.5-flash is no longer available to new users. Please update your code to use models/gemini-3.5-flash-lite; api key=%s"}}
                        """.formatted(fakeApiKey)));
        AiGuideRequest request = new AiGuideRequest();
        request.setPrompt("Plan my trip");

        try {
            ResponseStatusException exception = assertThrows(
                    ResponseStatusException.class, () -> service.answer(request));

            assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatusCode());
            String loggedDetails = appender.list.stream()
                    .map(ILoggingEvent::getFormattedMessage)
                    .filter(message -> message.contains("HTTP status 404"))
                    .findFirst()
                    .orElseThrow();
            assertTrue(loggedDetails.contains("NOT_FOUND"));
            assertTrue(loggedDetails.contains("gemini-2.5-flash is no longer available to new users"));
            assertTrue(loggedDetails.contains("models/gemini-3.5-flash-lite"));
            assertTrue(loggedDetails.contains("[REDACTED]"));
            assertFalse(loggedDetails.contains(fakeApiKey));
            geminiServer.verify();
        } finally {
            logger.detachAppender(appender);
            appender.stop();
        }
    }

    @Test
    void answerReportsProviderRateLimitsWithoutReturningFallbackContent() {
        geminiServer.expect(requestTo(GEMINI_ENDPOINT))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));
        AiGuideRequest request = new AiGuideRequest();
        request.setPrompt("Plan my trip");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.answer(request));

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatusCode());
        geminiServer.verify();
    }

    @Test
    void answerRejectsEmptyGeminiMessage() {
        geminiServer.expect(requestTo(GEMINI_ENDPOINT))
                .andRespond(withSuccess("""
                        {"candidates":[{"content":{"role":"model","parts":[{"text":"  "}]}}]}
                        """, MediaType.APPLICATION_JSON));
        AiGuideRequest request = new AiGuideRequest();
        request.setPrompt("Plan my trip");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.answer(request));

        assertEquals(HttpStatus.BAD_GATEWAY, exception.getStatusCode());
        geminiServer.verify();
    }

    @Test
    void itineraryGenerationRequestsJsonFromTheConfiguredOllamaModel() {
        server.expect(requestTo(OLLAMA_ENDPOINT))
                .andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.model").value("test-model"))
                .andExpect(jsonPath("$.format").value("json"))
                .andExpect(jsonPath("$.messages[0].role").value("system"))
                .andExpect(jsonPath("$.messages[1].content", containsString("Trip and day context")))
                .andRespond(withSuccess("""
                        {"model":"test-model","message":{"role":"assistant","content":"{\\"activities\\":[]}"},"done":true}
                        """, MediaType.APPLICATION_JSON));

        assertEquals("{\"activities\":[]}", service.generateItinerary("Trip and day context"));
        server.verify();
    }

    @Test
    void answerReportsTimeoutsWithoutReturningFallbackContent() {
        geminiServer.expect(requestTo(GEMINI_ENDPOINT))
                .andRespond(withException(new SocketTimeoutException("timed out")));
        AiGuideRequest request = new AiGuideRequest();
        request.setPrompt("Plan my trip");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.answer(request));

        assertEquals(HttpStatus.GATEWAY_TIMEOUT, exception.getStatusCode());
        geminiServer.verify();
    }

    @Test
    void answerRejectsMalformedGeminiJson() {
        geminiServer.expect(requestTo(GEMINI_ENDPOINT))
                .andRespond(withSuccess("{not valid JSON", MediaType.APPLICATION_JSON));
        AiGuideRequest request = new AiGuideRequest();
        request.setPrompt("Plan my trip");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.answer(request));

        assertEquals(HttpStatus.BAD_GATEWAY, exception.getStatusCode());
        geminiServer.verify();
    }

    @Test
    void answerDoesNotCallOllamaWhenGeminiIsNotConfigured() {
        GeminiChatService unconfiguredGemini =
                new GeminiChatService(RestClient.builder().build(), "", "gemini-test");
        AiGuideService unconfiguredService =
                new AiGuideService(RestClient.builder().build(), "http://localhost:11434", "test-model",
                        unconfiguredGemini);
        AiGuideRequest request = new AiGuideRequest();
        request.setPrompt("Plan my trip");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> unconfiguredService.answer(request));

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatusCode());
    }

    @Test
    void recommendationOverviewUsesOnlyTheSuppliedDestinationRecords() {
        server.expect(requestTo(OLLAMA_ENDPOINT))
                .andExpect(jsonPath("$.messages[0].content",
                        containsString("Recommend only destinations present")))
                .andExpect(jsonPath("$.messages[1].content",
                        containsString("Paris; recorded estimated cost INR=not available")))
                .andRespond(withSuccess("""
                        {"model":"test-model","message":{"role":"assistant","content":"Paris matches the recorded preferences."},"done":true}
                        """, MediaType.APPLICATION_JSON));

        String result = service.recommendationOverview(
                "Interest: culture",
                "id=4; name=Paris; recorded estimated cost INR=not available");

        assertEquals("Paris matches the recorded preferences.", result);
        server.verify();
    }
}

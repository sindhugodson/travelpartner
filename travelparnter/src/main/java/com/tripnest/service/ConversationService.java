package com.tripnest.service;

import com.tripnest.dto.AiGuideRequest;
import com.tripnest.dto.ConversationDetailResponse;
import com.tripnest.dto.ConversationMessageResponse;
import com.tripnest.dto.ConversationSummaryResponse;
import com.tripnest.dto.SendConversationMessageRequest;
import com.tripnest.dto.SendConversationMessageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class ConversationService {

    private static final Pattern CREDENTIAL_ASSIGNMENT = Pattern.compile(
            "(?i)(\\b(?:api[_ -]?key|password|secret|token|authorization)\\b\\s*[:=]\\s*)[^\\r\\n]*");
    private static final Pattern GOOGLE_API_KEY = Pattern.compile("\\bAIza[0-9A-Za-z_-]{30,}\\b");
    private static final Pattern JWT = Pattern.compile(
            "\\beyJ[A-Za-z0-9_-]*\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\b");
    private static final List<String> DEFAULT_SUGGESTIONS = List.of(
            "Weather and packing advice",
            "Top sights and local food",
            "Budget tips",
            "Plan an itinerary");

    private final ConversationPersistenceService persistenceService;
    private final AiGuideService aiGuideService;

    public ConversationSummaryResponse createConversation(Long userId) {
        return persistenceService.createConversation(userId);
    }

    public List<ConversationSummaryResponse> getConversations(Long userId) {
        return persistenceService.getConversations(userId);
    }

    public ConversationDetailResponse getConversation(Long conversationId, Long userId) {
        return persistenceService.getConversation(conversationId, userId);
    }

    public void deleteConversation(Long conversationId, Long userId) {
        persistenceService.deleteConversation(conversationId, userId);
    }

    public SendConversationMessageResponse sendMessage(
            Long conversationId, Long userId, SendConversationMessageRequest request) {
        String content = sanitize(request.getContent().trim());
        if (content.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Message content is required");
        }

        String clientMessageId = request.getClientMessageId();
        ConversationMessageResponse userMessage = persistenceService.addUserMessage(
                conversationId, userId, clientMessageId, content);
        var existingAssistant = persistenceService.findAssistantMessage(
                conversationId, userId, clientMessageId);
        if (existingAssistant.isPresent()) {
            return new SendConversationMessageResponse(
                    persistenceService.getSummary(conversationId, userId),
                    userMessage,
                    existingAssistant.get(),
                    DEFAULT_SUGGESTIONS);
        }

        AiGuideRequest guideRequest = new AiGuideRequest();
        guideRequest.setPrompt(userMessage.content());
        guideRequest.setContext(sanitize(request.getContext()));
        guideRequest.setHistory(persistenceService.getHistoryBefore(
                conversationId, userId, userMessage.id()));
        var guideResponse = aiGuideService.answer(guideRequest);
        if (guideResponse == null || guideResponse.getText() == null
                || guideResponse.getText().isBlank() || guideResponse.getText().length() > 12000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY, "The local AI provider returned an invalid response");
        }

        String assistantContent = sanitize(guideResponse.getText().trim());
        if (assistantContent.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY, "The local AI provider returned an invalid response");
        }
        ConversationMessageResponse assistantMessage = persistenceService.addAssistantMessage(
                conversationId, userId, clientMessageId, assistantContent);
        List<String> suggestions = guideResponse.getSuggestions() == null
                ? List.of()
                : guideResponse.getSuggestions().stream()
                        .filter(value -> value != null && !value.isBlank())
                        .limit(5)
                        .toList();
        return new SendConversationMessageResponse(
                persistenceService.getSummary(conversationId, userId),
                userMessage,
                assistantMessage,
                suggestions);
    }

    private static String sanitize(String value) {
        if (value == null) {
            return null;
        }
        String sanitized = CREDENTIAL_ASSIGNMENT.matcher(value).replaceAll("$1[REDACTED]");
        sanitized = GOOGLE_API_KEY.matcher(sanitized).replaceAll("[REDACTED_API_KEY]");
        return JWT.matcher(sanitized).replaceAll("[REDACTED_TOKEN]");
    }
}

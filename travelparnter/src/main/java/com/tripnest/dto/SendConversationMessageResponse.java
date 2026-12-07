package com.tripnest.dto;

import java.util.List;

public record SendConversationMessageResponse(
        ConversationSummaryResponse conversation,
        ConversationMessageResponse userMessage,
        ConversationMessageResponse assistantMessage,
        List<String> suggestions) {
}

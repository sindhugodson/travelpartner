package com.tripnest.dto;

import java.time.LocalDateTime;

public record ConversationMessageResponse(
        Long id,
        String role,
        String content,
        String clientMessageId,
        LocalDateTime createdAt) {
}

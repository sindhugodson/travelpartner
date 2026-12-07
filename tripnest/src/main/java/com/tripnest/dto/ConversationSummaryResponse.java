package com.tripnest.dto;

import java.time.LocalDateTime;

public record ConversationSummaryResponse(
        Long id,
        String title,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {
}

package com.tripnest.dto;

import java.time.LocalDateTime;

public record SavedPlaceResponse(
        Long id,
        String providerPlaceId,
        String name,
        String description,
        String category,
        Double latitude,
        Double longitude,
        String imageUrl,
        String providerUrl,
        LocalDateTime createdAt) {
}

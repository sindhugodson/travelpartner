package com.tripnest.dto;

import java.math.BigDecimal;
import java.util.List;

public record DestinationRecommendationResponse(
        Long id,
        String name,
        String country,
        String description,
        List<String> categories,
        BigDecimal estimatedCostInr,
        Double latitude,
        Double longitude,
        Double distanceKm,
        String imageUrl,
        String imageAlt) {
}

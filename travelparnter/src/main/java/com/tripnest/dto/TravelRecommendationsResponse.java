package com.tripnest.dto;

import java.util.List;

public record TravelRecommendationsResponse(
        List<DestinationRecommendationResponse> recommendations,
        List<String> dataNotes,
        String aiSummary) {
}

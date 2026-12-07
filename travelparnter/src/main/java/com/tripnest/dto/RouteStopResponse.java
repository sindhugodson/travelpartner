package com.tripnest.dto;

import java.math.BigDecimal;

public record RouteStopResponse(
        Long activityId,
        String name,
        String description,
        String location,
        Double latitude,
        Double longitude,
        Integer sequenceNumber,
        Integer visitDurationMinutes,
        BigDecimal estimatedCostInr) {
}

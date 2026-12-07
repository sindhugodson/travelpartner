package com.tripnest.dto;

import java.math.BigDecimal;
import java.util.List;

public record TripDayRouteResponse(
        Integer dayNumber,
        List<RouteStopResponse> stops,
        List<MapCoordinateResponse> routeCoordinates,
        BigDecimal roadDistanceKm,
        BigDecimal estimatedTravelMinutes) {
}

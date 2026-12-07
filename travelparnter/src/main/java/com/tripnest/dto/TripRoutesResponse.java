package com.tripnest.dto;

import java.util.List;

public record TripRoutesResponse(Long tripId, List<TripDayRouteResponse> days) {
}

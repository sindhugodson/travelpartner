package com.tripnest.dto;

public record PlaceResponse(
        String providerPlaceId,
        String name,
        String address,
        String category,
        String description,
        Double latitude,
        Double longitude,
        Double distanceKm,
        String imageUrl,
        String sourceUrl) {
}

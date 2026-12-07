package com.tripnest.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record TravelRecommendationRequest(
        @NotBlank @Size(max = 150) String startingLocation,
        @Size(max = 150) String destination,
        Boolean destinationDiscovery,
        @NotNull LocalDate startDate,
        @NotNull LocalDate endDate,
        @Min(1) @Max(50) int travellerCount,
        @DecimalMin("0.00") BigDecimal budgetInr,
        List<@NotBlank @Size(max = 60) String> interests,
        @Size(max = 40) String travelType,
        @Min(1) @Max(20000) Integer maxDistanceKm,
        @Size(max = 200) String accommodationPreference,
        @Size(max = 200) String transportationPreference,
        List<@NotBlank @Size(max = 60) String> favouriteActivities,
        @DecimalMin("-90.0") @DecimalMax("90.0") Double startingLatitude,
        @DecimalMin("-180.0") @DecimalMax("180.0") Double startingLongitude) {
}

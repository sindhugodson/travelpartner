package com.tripnest.dto;

import com.tripnest.entity.TripStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * DTO for creating or updating a Trip.
 */
@Data
public class TripRequest {

    @NotBlank
    @Size(max = 100)
    private String title;

    @NotBlank
    @Size(max = 150)
    private String destination;

    @NotNull
    private LocalDate startDate;

    @NotNull
    private LocalDate endDate;

    @DecimalMin(value = "0.00", message = "Budget must be zero or greater")
    private BigDecimal budget;

    private TripStatus status;

    private String description;

    @Min(value = 1, message = "At least one traveler is required")
    private int numberOfTravelers = 1;
}

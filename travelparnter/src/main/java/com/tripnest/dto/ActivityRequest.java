package com.tripnest.dto;

import com.tripnest.entity.ActivityType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalTime;

/**
 * DTO for creating or updating an Activity.
 */
@Data
public class ActivityRequest {

    @NotBlank
    private String name;

    private String description;

    private ActivityType activityType = ActivityType.SIGHTSEEING;

    private LocalTime startTime;

    private LocalTime endTime;

    private String location;

    private BigDecimal cost;

    @DecimalMin("-90.0")
    @DecimalMax("90.0")
    private Double latitude;

    @DecimalMin("-180.0")
    @DecimalMax("180.0")
    private Double longitude;

    @Min(1)
    @Max(1440)
    private Integer visitDurationMinutes;

    @Min(1)
    private Integer sequenceNumber;
}

package com.tripnest.dto;

import lombok.Data;

import java.math.BigDecimal;

/**
 * DTO returned when reading a Destination.
 */
@Data
public class DestinationResponse {

    private Long id;
    private String name;
    private String country;
    private String state;
    private String description;
    private String climate;
    private String bestTimeToVisit;
    private String popularAttractions;
    private Double latitude;
    private Double longitude;
    private String categories;
    private BigDecimal estimatedCostInr;
    private Integer typicalDurationDays;
    private String imageUrl;
    private String informationSourceUrl;
    private String imageAttribution;
    private String imageSourceUrl;
}

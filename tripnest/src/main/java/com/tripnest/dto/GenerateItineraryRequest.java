package com.tripnest.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class GenerateItineraryRequest {

    @Size(max = 2000)
    private String preferences;
}

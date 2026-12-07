package com.tripnest.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class AiGuideRequest {

    @NotBlank
    @Size(max = 2000)
    private String prompt;

    @Size(max = 12000)
    private String context;

    @Size(max = 20)
    private List<@Size(max = 2000) String> history;
}

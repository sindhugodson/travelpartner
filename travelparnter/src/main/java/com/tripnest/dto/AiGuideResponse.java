package com.tripnest.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

@Data
@AllArgsConstructor
public class AiGuideResponse {
    private String text;
    private List<String> suggestions;
}

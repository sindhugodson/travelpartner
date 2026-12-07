package com.tripnest.controller;

import com.tripnest.dto.AiGuideRequest;
import com.tripnest.dto.AiGuideResponse;
import com.tripnest.dto.TravelRecommendationRequest;
import com.tripnest.dto.TravelRecommendationsResponse;
import com.tripnest.service.DestinationRecommendationService;
import com.tripnest.service.AiGuideService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai/guide")
@RequiredArgsConstructor
public class AiGuideController {

    private final AiGuideService aiGuideService;
    private final DestinationRecommendationService destinationRecommendationService;

    @PostMapping
    public ResponseEntity<AiGuideResponse> answer(@Valid @RequestBody AiGuideRequest request) {
        return ResponseEntity.ok(aiGuideService.answer(request));
    }

    @PostMapping("/recommendations")
    public ResponseEntity<TravelRecommendationsResponse> recommendations(
            @Valid @RequestBody TravelRecommendationRequest request) {
        return ResponseEntity.ok(destinationRecommendationService.recommend(request));
    }
}

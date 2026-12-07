package com.tripnest.controller;

import com.tripnest.dto.TripRoutesResponse;
import com.tripnest.security.services.UserDetailsImpl;
import com.tripnest.service.TripRouteService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/trips/{tripId}/route")
@RequiredArgsConstructor
public class TripRouteController {

    private final TripRouteService tripRouteService;

    @GetMapping
    public ResponseEntity<TripRoutesResponse> getRoutes(
            @PathVariable Long tripId,
            @RequestParam(required = false) Integer dayNumber,
            @AuthenticationPrincipal UserDetailsImpl currentUser) {
        return ResponseEntity.ok(tripRouteService.getRoutes(tripId, currentUser.getId(), dayNumber));
    }
}

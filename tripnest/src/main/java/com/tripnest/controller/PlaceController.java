package com.tripnest.controller;

import com.tripnest.dto.PlaceResponse;
import com.tripnest.service.OpenStreetMapPlaceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/places")
@RequiredArgsConstructor
public class PlaceController {

    private final OpenStreetMapPlaceService placeService;

    @GetMapping("/search")
    public ResponseEntity<List<PlaceResponse>> search(
            @RequestParam("q") String query,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) Double radiusKm) {
        return ResponseEntity.ok(placeService.search(query, latitude, longitude, radiusKm));
    }
}

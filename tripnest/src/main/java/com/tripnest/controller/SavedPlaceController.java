package com.tripnest.controller;

import com.tripnest.dto.SavedPlaceRequest;
import com.tripnest.dto.SavedPlaceResponse;
import com.tripnest.security.services.UserDetailsImpl;
import com.tripnest.service.SavedPlaceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/user/saved-places")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class SavedPlaceController {

    private final SavedPlaceService savedPlaceService;

    @GetMapping
    public ResponseEntity<List<SavedPlaceResponse>> getSavedPlaces(
            @AuthenticationPrincipal UserDetailsImpl currentUser) {
        return ResponseEntity.ok(savedPlaceService.getSavedPlaces(currentUser.getId()));
    }

    @PostMapping
    public ResponseEntity<SavedPlaceResponse> save(
            @AuthenticationPrincipal UserDetailsImpl currentUser,
            @Valid @RequestBody SavedPlaceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedPlaceService.save(currentUser.getId(), request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal UserDetailsImpl currentUser,
            @PathVariable Long id) {
        savedPlaceService.delete(id, currentUser.getId());
        return ResponseEntity.noContent().build();
    }
}

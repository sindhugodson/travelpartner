package com.tripnest.service;

import com.tripnest.dto.SavedPlaceRequest;
import com.tripnest.dto.SavedPlaceResponse;
import com.tripnest.entity.SavedPlace;
import com.tripnest.repository.SavedPlaceRepository;
import com.tripnest.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class SavedPlaceService {

    private final SavedPlaceRepository savedPlaceRepository;
    private final UserRepository userRepository;

    public SavedPlaceResponse save(Long userId, SavedPlaceRequest request) {
        validateOptionalUrl(request.imageUrl());
        validateOptionalUrl(request.providerUrl());
        if (!Double.isFinite(request.latitude()) || !Double.isFinite(request.longitude())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Place coordinates must be finite values");
        }

        SavedPlace place = savedPlaceRepository.findByUserIdAndProviderPlaceId(userId, request.providerPlaceId())
                .orElseGet(() -> {
                    SavedPlace created = new SavedPlace();
                    created.setUser(userRepository.findById(userId)
                            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found")));
                    created.setProviderPlaceId(request.providerPlaceId());
                    created.setCreatedAt(LocalDateTime.now());
                    return created;
                });
        place.setName(request.name().trim());
        place.setDescription(request.description());
        place.setCategory(request.category());
        place.setLatitude(request.latitude());
        place.setLongitude(request.longitude());
        place.setImageUrl(request.imageUrl());
        place.setProviderUrl(request.providerUrl());
        return toResponse(savedPlaceRepository.save(place));
    }

    @Transactional(readOnly = true)
    public List<SavedPlaceResponse> getSavedPlaces(Long userId) {
        return savedPlaceRepository.findAllByUserIdOrderByCreatedAtDesc(userId)
                .stream().map(SavedPlaceService::toResponse).toList();
    }

    public void delete(Long id, Long userId) {
        SavedPlace place = savedPlaceRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Saved place not found"));
        savedPlaceRepository.delete(place);
    }

    private static void validateOptionalUrl(String value) {
        if (value == null || value.isBlank()) {
            return;
        }
        try {
            URI uri = URI.create(value);
            if (uri.getHost() == null || !("http".equalsIgnoreCase(uri.getScheme())
                    || "https".equalsIgnoreCase(uri.getScheme()))) {
                throw new IllegalArgumentException("Invalid URL");
            }
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Place URLs must use HTTP or HTTPS", exception);
        }
    }

    private static SavedPlaceResponse toResponse(SavedPlace place) {
        return new SavedPlaceResponse(
                place.getId(), place.getProviderPlaceId(), place.getName(), place.getDescription(),
                place.getCategory(), place.getLatitude(), place.getLongitude(), place.getImageUrl(),
                place.getProviderUrl(), place.getCreatedAt());
    }
}

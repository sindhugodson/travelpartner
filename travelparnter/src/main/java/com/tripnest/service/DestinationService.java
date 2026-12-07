package com.tripnest.service;

import com.tripnest.dto.DestinationResponse;
import com.tripnest.entity.Destination;
import com.tripnest.repository.DestinationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

/**
 * Service for browsing and searching destinations.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DestinationService {

    private final DestinationRepository destinationRepository;

    public List<DestinationResponse> getAllDestinations() {
        return destinationRepository.findAll()
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public List<DestinationResponse> searchDestinations(String query) {
        if (query == null) {
            return List.of();
        }
        if (query.length() > 120) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Destination searches cannot exceed 120 characters");
        }
        String normalizedQuery = query.trim().replaceAll("[,;]+", " ").replaceAll("\\s+", " ").trim();
        if (normalizedQuery.isEmpty()) {
            return List.of();
        }

        String[] terms = normalizedQuery.toLowerCase(Locale.ROOT).split(" ");
        Specification<Destination> specification = (root, criteriaQuery, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();
            for (String term : terms) {
                String pattern = "%" + escapeLike(term) + "%";
                predicates.add(criteriaBuilder.or(
                        criteriaBuilder.like(criteriaBuilder.lower(root.<String>get("name")), pattern, '\\'),
                        criteriaBuilder.like(criteriaBuilder.lower(root.<String>get("state")), pattern, '\\'),
                        criteriaBuilder.like(criteriaBuilder.lower(root.<String>get("country")), pattern, '\\')));
            }
            return criteriaBuilder.and(predicates.toArray(Predicate[]::new));
        };

        return destinationRepository.findAll(specification, Sort.by(Sort.Direction.ASC, "id"))
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public DestinationResponse getById(Long id) {
        Destination dest = destinationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Destination not found"));
        return toResponse(dest);
    }

    private DestinationResponse toResponse(Destination dest) {
        DestinationResponse res = new DestinationResponse();
        res.setId(dest.getId());
        res.setName(dest.getName());
        res.setCountry(dest.getCountry());
        res.setState(dest.getState());
        res.setDescription(dest.getDescription());
        res.setClimate(dest.getClimate());
        res.setBestTimeToVisit(dest.getBestTimeToVisit());
        res.setPopularAttractions(dest.getPopularAttractions());
        res.setLatitude(dest.getLatitude());
        res.setLongitude(dest.getLongitude());
        res.setCategories(dest.getCategories());
        res.setEstimatedCostInr(dest.getEstimatedCostInr());
        res.setTypicalDurationDays(dest.getTypicalDurationDays());
        res.setImageUrl(dest.getImageUrl());
        res.setInformationSourceUrl(dest.getInformationSourceUrl());
        res.setImageAttribution(dest.getImageAttribution());
        res.setImageSourceUrl(dest.getImageSourceUrl());
        return res;
    }

    private static String escapeLike(String term) {
        return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}

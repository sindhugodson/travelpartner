package com.tripnest.service;

import com.tripnest.dto.DestinationRecommendationResponse;
import com.tripnest.dto.TravelRecommendationRequest;
import com.tripnest.dto.TravelRecommendationsResponse;
import com.tripnest.entity.Destination;
import com.tripnest.repository.DestinationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class DestinationRecommendationService {

    private final DestinationRepository destinationRepository;
    private final OpenStreetMapPlaceService placeService;
    private final AiGuideService aiGuideService;

    @Transactional(readOnly = true)
    public TravelRecommendationsResponse recommend(TravelRecommendationRequest request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Travel end date must be on or after the start date");
        }
        validateDistance(request.maxDistanceKm());
        validateCoordinates(request.startingLatitude(), request.startingLongitude());

        String destinationQuery = normalize(request.destination());
        List<String> interests = request.interests() == null
                ? List.of()
                : request.interests().stream().map(DestinationRecommendationService::normalize)
                        .filter(value -> !value.isBlank()).toList();
        String travelType = normalize(request.travelType());
        int tripDurationDays = Math.toIntExact(ChronoUnit.DAYS.between(request.startDate(), request.endDate()) + 1);

        Double originLatitude = request.startingLatitude();
        Double originLongitude = request.startingLongitude();
        if (request.maxDistanceKm() != null) {
            if (originLatitude == null) {
                var originResults = placeService.search(request.startingLocation(), null, null, null);
                if (originResults.isEmpty()) {
                    throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                            "Starting location could not be resolved. Search for and select a valid location.");
                }
                originLatitude = originResults.get(0).latitude();
                originLongitude = originResults.get(0).longitude();
            }
        }

        List<Destination> catalogue = destinationRepository.findAll();
        List<String> dataNotes = new ArrayList<>();
        if (request.budgetInr() != null
                && catalogue.stream().anyMatch(destination -> destination.getEstimatedCostInr() == null)) {
            dataNotes.add("Some destinations have no reliable cost estimate; the budget filter only excludes destinations with known estimates over your budget.");
        }
        if (catalogue.stream().anyMatch(destination -> destination.getTypicalDurationDays() == null)) {
            dataNotes.add("Typical destination durations are not available in the catalogue, so trip length cannot be used to rank destinations.");
        }
        if (request.maxDistanceKm() != null
                && catalogue.stream().anyMatch(destination -> destination.getLatitude() == null
                        || destination.getLongitude() == null)) {
            dataNotes.add("Destinations without coordinates are excluded from distance-filtered results.");
        }

        final Double latitude = originLatitude;
        final Double longitude = originLongitude;
        List<ScoredDestination> matches = catalogue.stream()
                .filter(destination -> matchesLocation(destination, destinationQuery))
                .filter(destination -> matchesInterests(destination, interests))
                .filter(destination -> matchesTravelType(destination, travelType))
                .filter(destination -> request.budgetInr() == null
                        || destination.getEstimatedCostInr() == null
                        || destination.getEstimatedCostInr().compareTo(request.budgetInr()) <= 0)
                .filter(destination -> destination.getTypicalDurationDays() == null
                        || destination.getTypicalDurationDays() <= tripDurationDays)
                .map(destination -> new ScoredDestination(destination,
                        latitude == null || destination.getLatitude() == null || destination.getLongitude() == null
                                ? null
                                : distanceKm(latitude, longitude, destination.getLatitude(), destination.getLongitude())))
                .filter(scored -> request.maxDistanceKm() == null
                        || (scored.distanceKm() != null && scored.distanceKm() <= request.maxDistanceKm()))
                .sorted(Comparator.comparingInt((ScoredDestination scored) ->
                                interestScore(scored.destination(), interests, travelType)).reversed()
                        .thenComparing(scored -> scored.destination().getName(), String.CASE_INSENSITIVE_ORDER))
                .toList();

        List<DestinationRecommendationResponse> recommendations = matches.stream()
                .map(scored -> toResponse(scored.destination(), scored.distanceKm()))
                .toList();
        String aiSummary = null;
        if (!recommendations.isEmpty()) {
            try {
                aiSummary = aiGuideService.recommendationOverview(
                        preferenceSummary(request, tripDurationDays),
                        destinationSummary(matches));
            } catch (ResponseStatusException exception) {
                if (!isLocalAiUnavailable(exception)) {
                    throw exception;
                }
                dataNotes.add("Local AI is unavailable. These recommendations are filtered from TripNest destination records and are not AI-generated.");
            }
        }

        return new TravelRecommendationsResponse(recommendations, List.copyOf(dataNotes), aiSummary);
    }

    private static boolean isLocalAiUnavailable(ResponseStatusException exception) {
        int status = exception.getStatusCode().value();
        return status == HttpStatus.BAD_GATEWAY.value()
                || status == HttpStatus.SERVICE_UNAVAILABLE.value()
                || status == HttpStatus.GATEWAY_TIMEOUT.value();
    }

    private static String preferenceSummary(TravelRecommendationRequest request, int tripDurationDays) {
        return "Starting location: " + request.startingLocation()
                + "\nDestination filter: " + Objects.toString(request.destination(), "any")
                + "\nDates: " + request.startDate() + " to " + request.endDate()
                + "\nDuration: " + tripDurationDays + " days"
                + "\nTravelers: " + request.travellerCount()
                + "\nBudget INR: " + Objects.toString(request.budgetInr(), "not provided")
                + "\nInterests: " + Objects.toString(request.interests(), "none")
                + "\nTravel type: " + Objects.toString(request.travelType(), "any")
                + "\nAccommodation: " + Objects.toString(request.accommodationPreference(), "not provided")
                + "\nTransportation: " + Objects.toString(request.transportationPreference(), "not provided")
                + "\nFavorite activities: " + Objects.toString(request.favouriteActivities(), "none");
    }

    private static String destinationSummary(List<ScoredDestination> matches) {
        return matches.stream().limit(20)
                .map(scored -> {
                    Destination destination = scored.destination();
                    String description = Objects.toString(destination.getDescription(), "not available");
                    if (description.length() > 300) {
                        description = description.substring(0, 300);
                    }
                    return "id=" + destination.getId()
                            + "; name=" + Objects.toString(destination.getName(), "not available")
                            + "; country=" + Objects.toString(destination.getCountry(), "not available")
                            + "; categories=" + Objects.toString(destination.getCategories(), "not available")
                            + "; description=" + description
                            + "; recorded estimated cost INR="
                            + Objects.toString(destination.getEstimatedCostInr(), "not available");
                })
                .collect(java.util.stream.Collectors.joining("\n"));
    }

    private static boolean matchesLocation(Destination destination, String query) {
        return query.isBlank()
                || contains(destination.getName(), query)
                || contains(destination.getCountry(), query);
    }

    private static boolean matchesInterests(Destination destination, List<String> interests) {
        return interests.isEmpty() || interests.stream().anyMatch(term -> searchableText(destination).contains(term));
    }

    private static boolean matchesTravelType(Destination destination, String travelType) {
        return travelType.isBlank() || searchableText(destination).contains(travelType);
    }

    private static int interestScore(Destination destination, List<String> interests, String travelType) {
        String text = searchableText(destination);
        int score = (int) interests.stream().filter(text::contains).count();
        return score + (travelType.isBlank() || !text.contains(travelType) ? 0 : 1);
    }

    private static String searchableText(Destination destination) {
        return normalize(String.join(" ",
                Objects.toString(destination.getName(), ""),
                Objects.toString(destination.getCountry(), ""),
                Objects.toString(destination.getDescription(), ""),
                Objects.toString(destination.getClimate(), ""),
                Objects.toString(destination.getPopularAttractions(), ""),
                Objects.toString(destination.getCategories(), "")));
    }

    private static boolean contains(String value, String query) {
        return value != null && normalize(value).contains(query);
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private static void validateDistance(Integer maxDistanceKm) {
        if (maxDistanceKm != null && (maxDistanceKm < 1 || maxDistanceKm > 20000)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Maximum distance must be between 1 and 20000 km");
        }
    }

    private static void validateCoordinates(Double latitude, Double longitude) {
        if ((latitude == null) != (longitude == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Starting latitude and longitude must be supplied together");
        }
        if (latitude != null && (!Double.isFinite(latitude) || !Double.isFinite(longitude)
                || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Starting coordinates are out of range");
        }
    }

    private static double distanceKm(double lat1, double lon1, double lat2, double lon2) {
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    private static DestinationRecommendationResponse toResponse(Destination destination, Double distanceKm) {
        List<String> categories = destination.getCategories() == null || destination.getCategories().isBlank()
                ? List.of()
                : java.util.Arrays.stream(destination.getCategories().split(","))
                        .map(String::trim).filter(value -> !value.isBlank()).toList();
        return new DestinationRecommendationResponse(
                destination.getId(),
                destination.getName(),
                destination.getCountry(),
                destination.getDescription(),
                categories,
                destination.getEstimatedCostInr(),
                destination.getLatitude(),
                destination.getLongitude(),
                distanceKm,
                destination.getImageUrl(),
                destination.getName());
    }

    private record ScoredDestination(Destination destination, Double distanceKm) {
    }
}

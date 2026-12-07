package com.tripnest.service;

import com.tripnest.dto.MapCoordinateResponse;
import com.tripnest.dto.RouteStopResponse;
import com.tripnest.dto.TripDayRouteResponse;
import com.tripnest.dto.TripRoutesResponse;
import com.tripnest.entity.Activity;
import com.tripnest.entity.Itinerary;
import com.tripnest.entity.MemberStatus;
import com.tripnest.entity.Trip;
import com.tripnest.repository.ItineraryRepository;
import com.tripnest.repository.TripMemberRepository;
import com.tripnest.repository.TripRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@Slf4j
public class TripRouteService {

    private final TripRepository tripRepository;
    private final ItineraryRepository itineraryRepository;
    private final TripMemberRepository tripMemberRepository;
    private final RestClient restClient;

    public TripRouteService(
            TripRepository tripRepository,
            ItineraryRepository itineraryRepository,
            TripMemberRepository tripMemberRepository,
            RestClient.Builder builder,
            @Value("${tripnest.maps.osrmUrl:https://router.project-osrm.org}") String osrmUrl) {
        this.tripRepository = tripRepository;
        this.itineraryRepository = itineraryRepository;
        this.tripMemberRepository = tripMemberRepository;
        this.restClient = builder.baseUrl(osrmUrl).build();
    }

    @Transactional(readOnly = true)
    public TripRoutesResponse getRoutes(Long tripId, Long userId, Integer dayNumber) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip not found"));
        boolean owner = trip.getUser().getId().equals(userId);
        boolean acceptedMember = tripMemberRepository.findByTripIdAndUserId(tripId, userId)
                .map(member -> member.getStatus() == MemberStatus.ACCEPTED)
                .orElse(false);
        if (!owner && !acceptedMember) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this trip");
        }

        List<Itinerary> itineraries = itineraryRepository.findByTripIdOrderByDayNumberAsc(tripId);
        if (dayNumber != null) {
            itineraries = itineraries.stream()
                    .filter(itinerary -> itinerary.getDayNumber().equals(dayNumber))
                    .toList();
            if (itineraries.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip day not found");
            }
        }

        List<TripDayRouteResponse> days = itineraries.stream().map(this::routeDay).toList();
        return new TripRoutesResponse(tripId, days);
    }

    private TripDayRouteResponse routeDay(Itinerary itinerary) {
        List<Activity> activities = itinerary.getActivities().stream()
                .sorted(Comparator.comparing(Activity::getSequenceNumber,
                                Comparator.nullsLast(Integer::compareTo))
                        .thenComparing(Activity::getStartTime, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
        List<RouteStopResponse> stops = activities.stream().map(activity -> new RouteStopResponse(
                activity.getId(),
                activity.getName(),
                activity.getDescription(),
                activity.getLocation(),
                activity.getLatitude(),
                activity.getLongitude(),
                activity.getSequenceNumber(),
                activity.getVisitDurationMinutes(),
                activity.getCost())).toList();

        List<Activity> routable = activities.stream()
                .filter(activity -> activity.getLatitude() != null && activity.getLongitude() != null)
                .toList();
        if (routable.size() < 2) {
            return new TripDayRouteResponse(itinerary.getDayNumber(), stops, List.of(), null, null);
        }
        return requestRoadRoute(itinerary.getDayNumber(), stops, routable);
    }

    private TripDayRouteResponse requestRoadRoute(
            Integer dayNumber, List<RouteStopResponse> stops, List<Activity> activities) {
        String coordinates = activities.stream()
                .map(activity -> activity.getLongitude() + "," + activity.getLatitude())
                .collect(java.util.stream.Collectors.joining(";"));
        try {
            Map<String, Object> response = restClient.get()
                    .uri("/route/v1/driving/" + coordinates
                            + "?overview=full&geometries=geojson&steps=false")
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            if (response == null || !"Ok".equals(response.get("code"))
                    || !(response.get("routes") instanceof List<?> routes) || routes.isEmpty()
                    || !(routes.get(0) instanceof Map<?, ?> route)) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Routing provider returned no road route");
            }
            List<MapCoordinateResponse> routeCoordinates = extractCoordinates(route);
            Double distanceMeters = numberValue(route.get("distance"));
            Double durationSeconds = numberValue(route.get("duration"));
            if (routeCoordinates.size() < 2 || distanceMeters == null || durationSeconds == null) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Routing provider returned incomplete route data");
            }
            return new TripDayRouteResponse(
                    dayNumber,
                    stops,
                    routeCoordinates,
                    BigDecimal.valueOf(distanceMeters / 1000).setScale(2, RoundingMode.HALF_UP),
                    BigDecimal.valueOf(durationSeconds / 60).setScale(1, RoundingMode.HALF_UP));
        } catch (RestClientException exception) {
            log.warn("Road routing provider request failed.");
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Road routing is temporarily unavailable", exception);
        }
    }

    private static List<MapCoordinateResponse> extractCoordinates(Map<?, ?> route) {
        if (!(route.get("geometry") instanceof Map<?, ?> geometry)
                || !(geometry.get("coordinates") instanceof List<?> coordinates)) {
            return List.of();
        }
        List<MapCoordinateResponse> result = new ArrayList<>();
        for (Object point : coordinates) {
            if (point instanceof List<?> pair && pair.size() >= 2) {
                Double longitude = numberValue(pair.get(0));
                Double latitude = numberValue(pair.get(1));
                if (latitude != null && longitude != null
                        && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180) {
                    result.add(new MapCoordinateResponse(latitude, longitude));
                }
            }
        }
        return List.copyOf(result);
    }

    private static Double numberValue(Object value) {
        if (value instanceof Number number) {
            double result = number.doubleValue();
            return Double.isFinite(result) ? result : null;
        }
        if (value instanceof String text) {
            try {
                double result = Double.parseDouble(text);
                return Double.isFinite(result) ? result : null;
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }
}

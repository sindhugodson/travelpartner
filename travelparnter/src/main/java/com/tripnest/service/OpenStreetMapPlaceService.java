package com.tripnest.service;

import com.tripnest.dto.PlaceResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
public class OpenStreetMapPlaceService {

    private static final long CACHE_TTL_NANOS = Duration.ofHours(24).toNanos();
    private static final long MIN_REQUEST_INTERVAL_NANOS = Duration.ofSeconds(1).toNanos();
    private static final int MAX_CACHE_ENTRIES = 500;

    private final RestClient restClient;
    private final String userAgent;
    private final Map<String, CachedPlaces> cache = new ConcurrentHashMap<>();
    private final Object requestLock = new Object();
    private long lastRequestAtNanos;

    public OpenStreetMapPlaceService(
            RestClient.Builder builder,
            @Value("${tripnest.maps.nominatimUrl:https://nominatim.openstreetmap.org/search}") String nominatimUrl,
            @Value("${tripnest.maps.userAgent:TripNest/1.0}") String userAgent) {
        this.restClient = builder.baseUrl(nominatimUrl).build();
        this.userAgent = userAgent;
    }

    public List<PlaceResponse> search(String query, Double latitude, Double longitude, Double radiusKm) {
        String normalizedQuery = query == null ? "" : query.trim().replaceAll("\\s+", " ");
        if (normalizedQuery.length() < 2 || normalizedQuery.length() > 120) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Place searches must contain between 2 and 120 characters");
        }
        validateCoordinates(latitude, longitude, radiusKm);

        String key = cacheKey(normalizedQuery, latitude, longitude, radiusKm);
        CachedPlaces cached = cache.get(key);
        long now = System.nanoTime();
        if (cached != null && now - cached.createdAtNanos < CACHE_TTL_NANOS) {
            return cached.places;
        }

        synchronized (requestLock) {
            cached = cache.get(key);
            now = System.nanoTime();
            if (cached != null && now - cached.createdAtNanos < CACHE_TTL_NANOS) {
                return cached.places;
            }
            waitForRequestSlot();
            try {
                List<Map<String, Object>> results = restClient.get()
                        .uri(uriBuilder -> {
                            uriBuilder.queryParam("q", normalizedQuery)
                                    .queryParam("format", "jsonv2")
                                    .queryParam("addressdetails", 1)
                                    .queryParam("extratags", 1)
                                    .queryParam("limit", 20);
                            if (latitude != null) {
                                uriBuilder.queryParam("viewbox", viewbox(latitude, longitude, radiusKm));
                                uriBuilder.queryParam("bounded", 1);
                            }
                            return uriBuilder.build();
                        })
                        .header(HttpHeaders.USER_AGENT, userAgent)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en")
                        .retrieve()
                        .body(new ParameterizedTypeReference<>() {});
                List<PlaceResponse> places = mapResults(results, latitude, longitude, radiusKm);
                evictExpiredEntries();
                cache.put(key, new CachedPlaces(List.copyOf(places), System.nanoTime()));
                return places;
            } catch (RestClientException exception) {
                log.warn("OpenStreetMap place search failed.");
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Place search is temporarily unavailable", exception);
            }
        }
    }

    private List<PlaceResponse> mapResults(
            List<Map<String, Object>> results,
            Double centerLatitude,
            Double centerLongitude,
            Double radiusKm) {
        if (results == null || results.isEmpty()) {
            return List.of();
        }

        List<PlaceResponse> places = new ArrayList<>();
        for (Map<String, Object> result : results) {
            String osmType = stringValue(result.get("osm_type"));
            String osmId = stringValue(result.get("osm_id"));
            Double latitude = doubleValue(result.get("lat"));
            Double longitude = doubleValue(result.get("lon"));
            if (osmType == null || osmId == null || latitude == null || longitude == null) {
                continue;
            }
            Double distance = centerLatitude == null
                    ? null
                    : distanceKm(centerLatitude, centerLongitude, latitude, longitude);
            if (radiusKm != null && distance != null && distance > radiusKm) {
                continue;
            }

            Map<?, ?> extraTags = result.get("extratags") instanceof Map<?, ?> tags ? tags : Map.of();
            String name = stringValue(result.get("name"));
            if (name == null || name.isBlank()) {
                name = stringValue(result.get("display_name"));
            }
            String category = firstNonBlank(
                    stringValue(result.get("type")),
                    stringValue(result.get("class")));
            places.add(new PlaceResponse(
                    osmType + ":" + osmId,
                    name,
                    stringValue(result.get("display_name")),
                    category,
                    stringValue(extraTags.get("description")),
                    latitude,
                    longitude,
                    distance,
                    safeImageUrl(stringValue(extraTags.get("image"))),
                    "https://www.openstreetmap.org/" + osmType + "/" + osmId));
        }
        return List.copyOf(places);
    }

    private void waitForRequestSlot() {
        long remaining = MIN_REQUEST_INTERVAL_NANOS - (System.nanoTime() - lastRequestAtNanos);
        if (lastRequestAtNanos != 0 && remaining > 0) {
            try {
                long millis = remaining / 1_000_000;
                int nanos = (int) (remaining % 1_000_000);
                Thread.sleep(millis, nanos);
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Place search was interrupted", exception);
            }
        }
        lastRequestAtNanos = System.nanoTime();
    }

    private void evictExpiredEntries() {
        long now = System.nanoTime();
        cache.entrySet().removeIf(entry -> now - entry.getValue().createdAtNanos >= CACHE_TTL_NANOS);
        if (cache.size() >= MAX_CACHE_ENTRIES) {
            cache.clear();
        }
    }

    private static void validateCoordinates(Double latitude, Double longitude, Double radiusKm) {
        if ((latitude == null) != (longitude == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Latitude and longitude must be supplied together");
        }
        if (latitude != null && (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coordinates are out of range");
        }
        if (radiusKm != null && (latitude == null || radiusKm <= 0 || radiusKm > 100)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A radius between 0 and 100 km requires coordinates");
        }
    }

    private static String viewbox(double latitude, double longitude, Double radiusKm) {
        double effectiveRadius = radiusKm == null ? 20.0 : radiusKm;
        double latitudeDelta = effectiveRadius / 111.0;
        double longitudeScale = Math.max(0.01, Math.cos(Math.toRadians(latitude)));
        double longitudeDelta = effectiveRadius / (111.0 * longitudeScale);
        return (longitude - longitudeDelta) + "," + (latitude + latitudeDelta) + ","
                + (longitude + longitudeDelta) + "," + (latitude - latitudeDelta);
    }

    private static double distanceKm(double lat1, double lon1, double lat2, double lon2) {
        double earthRadiusKm = 6371.0088;
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    private static Double doubleValue(Object value) {
        if (value instanceof Number number) {
            return number.doubleValue();
        }
        if (value instanceof String text) {
            try {
                return Double.parseDouble(text);
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private static String stringValue(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private static String firstNonBlank(String preferred, String fallback) {
        return preferred == null || preferred.isBlank() ? fallback : preferred;
    }

    private static String safeImageUrl(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            URI uri = URI.create(value);
            return ("https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme()))
                    && uri.getHost() != null ? value : null;
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }

    private static String cacheKey(String query, Double latitude, Double longitude, Double radiusKm) {
        return query.toLowerCase(java.util.Locale.ROOT) + "|" + latitude + "|" + longitude + "|" + radiusKm;
    }

    private record CachedPlaces(List<PlaceResponse> places, long createdAtNanos) {
    }
}

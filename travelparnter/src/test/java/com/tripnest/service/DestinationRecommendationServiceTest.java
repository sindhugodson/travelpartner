package com.tripnest.service;

import com.tripnest.dto.PlaceResponse;
import com.tripnest.dto.TravelRecommendationRequest;
import com.tripnest.entity.Destination;
import com.tripnest.repository.DestinationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DestinationRecommendationServiceTest {

    @Mock
    private DestinationRepository destinationRepository;

    @Mock
    private OpenStreetMapPlaceService placeService;

    @Mock
    private AiGuideService aiGuideService;

    @InjectMocks
    private DestinationRecommendationService service;

    @Test
    void discoveryMatchesAvailableInterestsWithoutInventingCosts() {
        Destination paris = destination("Paris", "France", "Art and historic architecture", 48.8566, 2.3522,
                "culture,art,city");
        Destination bali = destination("Bali", "Indonesia", "Beaches and nature", -8.4095, 115.1889,
                "nature,beach");
        when(destinationRepository.findAll()).thenReturn(List.of(paris, bali));
        when(aiGuideService.recommendationOverview(anyString(), anyString()))
                .thenReturn("Paris matches the recorded culture and art interests.");

        var response = service.recommend(request(List.of("art"), "CULTURE", null));

        assertEquals(1, response.recommendations().size());
        assertEquals("Paris", response.recommendations().get(0).name());
        assertNull(response.recommendations().get(0).estimatedCostInr());
        assertEquals(1, response.dataNotes().size());
        assertEquals("Paris matches the recorded culture and art interests.", response.aiSummary());
    }

    @Test
    void keepsCatalogueRecommendationsWhenLocalAiIsUnavailable() {
        Destination paris = destination("Paris", "France", "Art and historic architecture",
                48.8566, 2.3522, "culture,art,city");
        when(destinationRepository.findAll()).thenReturn(List.of(paris));
        when(aiGuideService.recommendationOverview(anyString(), anyString()))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE, "Ollama is unavailable."));

        var response = service.recommend(request(List.of("art"), "CULTURE", null));

        assertEquals(1, response.recommendations().size());
        assertEquals("Paris", response.recommendations().get(0).name());
        assertNull(response.aiSummary());
        assertTrue(response.dataNotes().stream()
                .anyMatch(note -> note.contains("not AI-generated")));
    }

    @Test
    void distanceFilterUsesResolvedOriginAndCatalogueCoordinates() {
        Destination paris = destination("Paris", "France", "Art and historic architecture", 48.8566, 2.3522,
                "culture,art,city");
        Destination rome = destination("Rome", "Italy", "History and food", 41.9028, 12.4964,
                "culture,history,food");
        when(destinationRepository.findAll()).thenReturn(List.of(paris, rome));
        when(aiGuideService.recommendationOverview(anyString(), anyString()))
                .thenReturn("Paris is the only destination within the requested distance.");
        when(placeService.search("London", null, null, null)).thenReturn(List.of(
                new PlaceResponse("node:1", "London", "London", "city", null,
                        51.5074, -0.1278, null, null, null)));

        var response = service.recommend(request(null, null, 400));

        assertEquals(1, response.recommendations().size());
        assertEquals("Paris", response.recommendations().get(0).name());
        assertEquals(344.0, response.recommendations().get(0).distanceKm(), 2.0);
    }

    @Test
    void distanceFilterUsesSelectedCoordinatesWithoutRepeatingGeocoding() {
        Destination ooty = destination("Ooty", "India", "Nilgiri hill station",
                11.4126769, 76.7030504, "nature,hills");
        when(destinationRepository.findAll()).thenReturn(List.of(ooty));
        when(aiGuideService.recommendationOverview(anyString(), anyString()))
                .thenReturn("Ooty is within the selected distance.");

        var response = service.recommend(request(
                null, null, 366, "Ooty",
                9.2854376, 79.2497384));

        assertEquals(1, response.recommendations().size());
        assertEquals(365.435, response.recommendations().get(0).distanceKm(), 0.001);
        verifyNoInteractions(placeService);
    }

    @Test
    void distanceFilterExcludesDestinationOutsideSelectedRadius() {
        Destination ooty = destination("Ooty", "India", "Nilgiri hill station",
                11.4126769, 76.7030504, "nature,hills");
        when(destinationRepository.findAll()).thenReturn(List.of(ooty));

        var response = service.recommend(request(
                null, null, 365, "Ooty",
                9.2854376, 79.2497384));

        assertEquals(0, response.recommendations().size());
        verifyNoInteractions(placeService);
    }

    @Test
    void distanceFilterCalculatesFromVerifiedTamilNaduLocationCoordinates() {
        Destination ooty = destination("Ooty", "India", "Nilgiri hill station",
                11.4126769, 76.7030504, "nature,hills");
        when(destinationRepository.findAll()).thenReturn(List.of(ooty));
        when(aiGuideService.recommendationOverview(anyString(), anyString()))
                .thenReturn("Ooty matches the selected distance.");

        double[][] locationsAndDistances = {
                {9.2854376, 79.2497384, 365.435},
                {9.5205576, 78.5184635, 289.251},
                {13.0800915, 80.2807978, 430.706},
                {11.4126769, 76.7030504, 0.0},
                {9.9261153, 78.1140983, 226.045},
        };
        for (double[] location : locationsAndDistances) {
            var response = service.recommend(request(
                    null, null, 20000, "Ooty", location[0], location[1]));
            assertEquals(1, response.recommendations().size());
            assertEquals(location[2], response.recommendations().get(0).distanceKm(), 0.001);
        }

        verifyNoInteractions(placeService);
    }

    @Test
    void invalidSelectedCoordinatesAndMaximumDistanceAreRejected() {
        ResponseStatusException missingLongitude = assertThrows(ResponseStatusException.class,
                () -> service.recommend(request(null, null, 100, "", 9.2, null)));
        assertEquals(HttpStatus.BAD_REQUEST, missingLongitude.getStatusCode());

        ResponseStatusException outOfRange = assertThrows(ResponseStatusException.class,
                () -> service.recommend(request(null, null, 100, "", 91.0, 79.0)));
        assertEquals(HttpStatus.BAD_REQUEST, outOfRange.getStatusCode());

        ResponseStatusException invalidDistance = assertThrows(ResponseStatusException.class,
                () -> service.recommend(request(null, null, 20001, "", 9.2, 79.0)));
        assertEquals(HttpStatus.BAD_REQUEST, invalidDistance.getStatusCode());

        ResponseStatusException tooSmallDistance = assertThrows(ResponseStatusException.class,
                () -> service.recommend(request(null, null, 0, "", 9.2, 79.0)));
        assertEquals(HttpStatus.BAD_REQUEST, tooSmallDistance.getStatusCode());
    }

    @Test
    void unresolvedLegacyLocationReturnsClearUnprocessableError() {
        when(placeService.search("Invalid location", null, null, null)).thenReturn(List.of());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.recommend(request(
                        null, null, 100, "Ooty", "Invalid location", null, null)));

        assertEquals(HttpStatus.UNPROCESSABLE_ENTITY, exception.getStatusCode());
        assertEquals("Starting location could not be resolved. Search for and select a valid location.",
                exception.getReason());
    }

    private static TravelRecommendationRequest request(List<String> interests, String travelType, Integer maxDistanceKm) {
        return request(interests, travelType, maxDistanceKm, "", null, null);
    }

    private static TravelRecommendationRequest request(
            List<String> interests,
            String travelType,
            Integer maxDistanceKm,
            String destination,
            Double latitude,
            Double longitude) {
        String startingLocation = latitude == null
                ? "London"
                : "Thangachimadam, Ramanathapuram, Tamil Nadu, India";
        return request(interests, travelType, maxDistanceKm, destination,
                startingLocation, latitude, longitude);
    }

    private static TravelRecommendationRequest request(
            List<String> interests,
            String travelType,
            Integer maxDistanceKm,
            String destination,
            String startingLocation,
            Double latitude,
            Double longitude) {
        return new TravelRecommendationRequest(
                startingLocation,
                destination, true, LocalDate.of(2026, 6, 1), LocalDate.of(2026, 6, 4),
                2, null, interests, travelType, maxDistanceKm, null, null, List.of(), latitude, longitude);
    }

    private static Destination destination(
            String name, String country, String description, Double latitude, Double longitude, String categories) {
        Destination destination = new Destination();
        destination.setName(name);
        destination.setCountry(country);
        destination.setDescription(description);
        destination.setLatitude(latitude);
        destination.setLongitude(longitude);
        destination.setCategories(categories);
        return destination;
    }
}

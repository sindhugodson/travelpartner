package com.tripnest;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tripnest.dto.DestinationResponse;
import com.tripnest.dto.GenerateItineraryRequest;
import com.tripnest.dto.ItineraryResponse;
import com.tripnest.entity.Itinerary;
import com.tripnest.entity.Trip;
import com.tripnest.entity.User;
import com.tripnest.repository.ActivityRepository;
import com.tripnest.repository.ItineraryRepository;
import com.tripnest.repository.TripRepository;
import com.tripnest.repository.UserRepository;
import com.tripnest.service.AiGuideService;
import com.tripnest.service.AiItineraryService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:testdb;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.locations=classpath:db/h2-migration",
        "spring.jpa.hibernate.ddl-auto=validate",
        "tripnest.app.jwtSecret=test-secret-key-that-is-at-least-32-bytes-long"
})
class TripnestApplicationTests {

    @Autowired
    private AiItineraryService aiItineraryService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private ItineraryRepository itineraryRepository;

    @Autowired
    private ActivityRepository activityRepository;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AiGuideService aiGuideService;

    @Test
    void contextLoads() {
    }

    @Test
    void destinationSearchMatchesNamesStatesAndCountriesCaseInsensitively() throws Exception {
        for (String name : List.of(
                "Kerala", "Ooty", "Chennai", "Madurai", "Kodaikanal", "Munnar", "Goa", "Manali")) {
            assertTrue(searchDestinations(name).stream()
                    .anyMatch(destination -> name.equalsIgnoreCase(destination.getName())), name);
        }

        List<DestinationResponse> keralaResults = searchDestinations("kEraLa");
        assertTrue(keralaResults.stream().anyMatch(destination -> "Munnar".equals(destination.getName())));

        List<DestinationResponse> tamilNaduResults = searchDestinations("Tamil Nadu");
        assertTrue(tamilNaduResults.stream().anyMatch(destination -> "Ooty".equals(destination.getName())));
        assertTrue(tamilNaduResults.stream().anyMatch(destination -> "Chennai".equals(destination.getName())));
        assertTrue(tamilNaduResults.stream().anyMatch(destination -> "Madurai".equals(destination.getName())));
        assertTrue(tamilNaduResults.stream().anyMatch(destination -> "Kodaikanal".equals(destination.getName())));

        List<DestinationResponse> combinedQueryResults = searchDestinations("Chennai, Tamil Nadu, India");
        assertEquals(1, combinedQueryResults.size());
        assertEquals("Chennai", combinedQueryResults.get(0).getName());

        List<DestinationResponse> partialNameResults = searchDestinations("oot");
        assertTrue(partialNameResults.stream().anyMatch(destination -> "Ooty".equals(destination.getName())));
        List<DestinationResponse> indiaResults = searchDestinations("INDIA");
        assertTrue(indiaResults.stream().anyMatch(destination -> "Agra".equals(destination.getName())));
        assertFalse(indiaResults.stream().anyMatch(destination -> "Bali".equals(destination.getName())));
        assertTrue(searchDestinations("   ").isEmpty());
        assertTrue(searchDestinations(" , ; ").isEmpty());
    }

    @Test
    void destinationSearchRejectsOverlongQueries() throws Exception {
        mockMvc.perform(get("/api/destinations/search").param("q", "x".repeat(121)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void destinationCardsAndDetailEndpointReturnPhotographsAndAttribution() throws Exception {
        List<DestinationResponse> destinations = objectMapper.readValue(
                mockMvc.perform(get("/api/destinations"))
                        .andExpect(status().isOk())
                        .andReturn()
                        .getResponse()
                        .getContentAsString(),
                new TypeReference<>() {});
        assertFalse(destinations.isEmpty());
        for (String name : List.of(
                "Kerala", "Ooty", "Chennai", "Madurai", "Kodaikanal", "Munnar", "Goa", "Manali")) {
            DestinationResponse curated = destinations.stream()
                    .filter(destination -> name.equals(destination.getName()))
                    .findFirst()
                    .orElseThrow();
            assertNotNull(curated.getImageUrl(), name + " image");
            assertNotNull(curated.getImageAttribution(), name + " image attribution");
            assertNotNull(curated.getImageSourceUrl(), name + " image source");
        }

        DestinationResponse munnar = destinations.stream()
                .filter(destination -> "Munnar".equals(destination.getName()))
                .findFirst()
                .orElseThrow();
        MvcResult detailResult = mockMvc.perform(get("/api/destinations/{id}", munnar.getId()))
                .andExpect(status().isOk())
                .andReturn();
        DestinationResponse detail = objectMapper.readValue(
                detailResult.getResponse().getContentAsString(), DestinationResponse.class);
        assertEquals("Kerala", detail.getState());
        assertNotNull(detail.getInformationSourceUrl());
        assertTrue(detail.getPopularAttractions().contains("Eravikulam National Park"));
    }

    @Test
    void generatedActivitiesPersistToTheExistingTripDay() {
        String unique = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        User user = userRepository.saveAndFlush(
                new User("ai-test-" + unique, "ai-test-" + unique + "@example.test", "not-a-real-password"));
        Trip trip = new Trip();
        trip.setTitle("AI integration test");
        trip.setDestination("Chennai, India");
        trip.setStartDate(LocalDate.of(2026, 12, 10));
        trip.setEndDate(LocalDate.of(2026, 12, 12));
        trip.setUser(user);
        Trip savedTrip = tripRepository.saveAndFlush(trip);
        Itinerary itinerary = new Itinerary();
        itinerary.setTrip(savedTrip);
        itinerary.setDayNumber(1);
        itinerary.setDate(LocalDate.of(2026, 12, 10));
        Itinerary savedItinerary = itineraryRepository.saveAndFlush(itinerary);
        when(aiGuideService.generateItinerary(anyString())).thenReturn("""
                {"activities":[
                  {"name":"Museum visit","description":"Explore local history","activityType":"SIGHTSEEING","startTime":"09:00:00","endTime":"10:00:00","location":"City museum","visitDurationMinutes":60},
                  {"name":"Lunch","description":"Try local food","activityType":"DINING","startTime":"11:00:00","endTime":"12:00:00","location":null,"visitDurationMinutes":60},
                  {"name":"Evening walk","description":"Relaxed walk","activityType":"SIGHTSEEING","startTime":"16:00:00","endTime":"17:00:00","location":"Waterfront","visitDurationMinutes":60}
                ]}
                """);

        try {
            ItineraryResponse generated = aiItineraryService.generateDay(
                    savedTrip.getId(), savedItinerary.getId(), user.getId(), new GenerateItineraryRequest());

            assertEquals(3, generated.getActivities().size());
            List<?> persistedActivities =
                    activityRepository.findByItineraryIdOrderBySequenceNumberAscStartTimeAsc(savedItinerary.getId());
            assertEquals(3, persistedActivities.size());
        } finally {
            tripRepository.deleteById(savedTrip.getId());
            userRepository.deleteById(user.getId());
        }
    }

    private List<DestinationResponse> searchDestinations(String query) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/destinations/search").param("q", query))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readValue(result.getResponse().getContentAsString(), new TypeReference<>() {});
    }
}

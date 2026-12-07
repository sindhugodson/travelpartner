package com.tripnest.service;

import com.tripnest.dto.ActivityRequest;
import com.tripnest.dto.GenerateItineraryRequest;
import com.tripnest.dto.ItineraryResponse;
import com.tripnest.entity.ActivityType;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.argThat;

@ExtendWith(MockitoExtension.class)
class AiItineraryServiceTest {

    @Mock
    private AiGuideService aiGuideService;

    @Mock
    private ItineraryService itineraryService;

    @Mock
    private ActivityService activityService;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

    @InjectMocks
    private AiItineraryService service;

    @Test
    void generatesAndPersistsValidatedActivitiesUsingTripAndDayContext() {
        when(itineraryService.getGenerationContext(8L, 12L, 5L)).thenReturn(
                new ItineraryService.GenerationContext(
                        "Chennai visit",
                        "Chennai, India",
                        LocalDate.of(2026, 12, 10),
                        LocalDate.of(2026, 12, 12),
                        new BigDecimal("10000.00"),
                        2,
                        "Architecture and local food",
                        1,
                        LocalDate.of(2026, 12, 10),
                        "Keep the afternoon relaxed"));
        when(aiGuideService.generateItinerary(contains("Chennai, India"))).thenReturn("""
                {"activities":[
                  {"name":"Visit the museum","description":"Explore local history","activityType":"SIGHTSEEING","startTime":"09:00:00","endTime":"10:00:00","location":"City museum","visitDurationMinutes":60},
                  {"name":"Lunch","description":"Try regional cuisine","activityType":"DINING","startTime":"11:00:00","endTime":"12:00:00","location":null,"visitDurationMinutes":60},
                  {"name":"Walk the waterfront","description":"Take an easy evening walk","activityType":"SIGHTSEEING","startTime":"16:00:00","endTime":"17:00:00","location":"Waterfront","visitDurationMinutes":60}
                ]}
                """);
        ItineraryResponse persisted = new ItineraryResponse();
        persisted.setId(12L);
        persisted.setTripId(8L);
        persisted.setActivities(List.of());
        when(itineraryService.getItinerary(8L, 12L, 5L)).thenReturn(persisted);

        GenerateItineraryRequest request = new GenerateItineraryRequest();
        request.setPreferences("local food");

        ItineraryResponse response = service.generateDay(8L, 12L, 5L, request);

        assertEquals(12L, response.getId());
        verify(aiGuideService).generateItinerary(argThat(prompt ->
                prompt.contains("Chennai, India")
                        && prompt.contains("Architecture and local food")
                        && prompt.contains("Keep the afternoon relaxed")
                        && prompt.contains("local food")));
        verify(activityService).addGeneratedActivities(eq(8L), eq(12L), eq(5L), argThat(activities ->
                activities.size() == 3
                        && activities.get(0).getSequenceNumber() == 1
                        && activities.get(0).getActivityType() == ActivityType.SIGHTSEEING
                        && activities.get(0).getCost() == null
                        && activities.get(0).getLatitude() == null
                        && activities.get(1).getSequenceNumber() == 2));
    }

    @Test
    void rejectsMalformedLocalAiJsonWithoutPersistingActivities() {
        when(itineraryService.getGenerationContext(8L, 12L, 5L)).thenReturn(
                new ItineraryService.GenerationContext(
                        "Trip", "Chennai", null, null, null, 1, null,
                        1, null, null));
        when(aiGuideService.generateItinerary(contains("Chennai"))).thenReturn("not JSON");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.generateDay(8L, 12L, 5L, new GenerateItineraryRequest()));

        assertEquals(HttpStatus.BAD_GATEWAY, exception.getStatusCode());
        verify(activityService, never()).addGeneratedActivities(eq(8L), eq(12L), eq(5L), anyList());
    }

    @Test
    void rejectsOverlappingOrInvalidSchedules() {
        when(itineraryService.getGenerationContext(8L, 12L, 5L)).thenReturn(
                new ItineraryService.GenerationContext(
                        "Trip", "Chennai", null, null, null, 1, null,
                        1, null, null));
        when(aiGuideService.generateItinerary(contains("Chennai"))).thenReturn("""
                {"activities":[
                  {"name":"Activity 1","activityType":"SIGHTSEEING","startTime":"09:00:00","endTime":"11:00:00","visitDurationMinutes":120},
                  {"name":"Activity 2","activityType":"DINING","startTime":"10:30:00","endTime":"12:00:00","visitDurationMinutes":90},
                  {"name":"Activity 3","activityType":"SIGHTSEEING","startTime":"13:00:00","endTime":"14:00:00","visitDurationMinutes":60}
                ]}
                """);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.generateDay(8L, 12L, 5L, new GenerateItineraryRequest()));

        assertEquals(HttpStatus.BAD_GATEWAY, exception.getStatusCode());
        verify(activityService, never()).addGeneratedActivities(eq(8L), eq(12L), eq(5L), anyList());
    }
}

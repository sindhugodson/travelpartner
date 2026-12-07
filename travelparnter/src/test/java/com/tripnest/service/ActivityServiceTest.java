package com.tripnest.service;

import com.tripnest.dto.ActivityRequest;
import com.tripnest.entity.Activity;
import com.tripnest.entity.Itinerary;
import com.tripnest.entity.Trip;
import com.tripnest.entity.User;
import com.tripnest.repository.ActivityRepository;
import com.tripnest.repository.ItineraryRepository;
import com.tripnest.repository.TripMemberRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.never;

@ExtendWith(MockitoExtension.class)
class ActivityServiceTest {

    @Mock
    private ActivityRepository activityRepository;

    @Mock
    private ItineraryRepository itineraryRepository;

    @Mock
    private TripMemberRepository tripMemberRepository;

    @InjectMocks
    private ActivityService activityService;

    @Test
    void getActivitiesRejectsUsersWithoutTripAccess() {
        User owner = new User();
        owner.setId(1L);
        Trip trip = new Trip();
        trip.setId(7L);
        trip.setUser(owner);
        Itinerary itinerary = new Itinerary();
        itinerary.setTrip(trip);

        when(itineraryRepository.findById(5L)).thenReturn(Optional.of(itinerary));
        when(tripMemberRepository.findByTripIdAndUserId(7L, 2L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> activityService.getActivities(5L, 2L));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verify(activityRepository, org.mockito.Mockito.never())
                .findByItineraryIdOrderByStartTimeAsc(5L);
    }

    @Test
    void addActivityRejectsIncompleteCoordinatePairs() {
        User owner = new User();
        owner.setId(1L);
        Trip trip = new Trip();
        trip.setId(7L);
        trip.setUser(owner);
        Itinerary itinerary = new Itinerary();
        itinerary.setId(5L);
        itinerary.setTrip(trip);

        when(itineraryRepository.findById(5L)).thenReturn(Optional.of(itinerary));

        ActivityRequest request = new ActivityRequest();
        request.setName("Museum");
        request.setLatitude(48.8606);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> activityService.addActivity(5L, 1L, request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(activityRepository, org.mockito.Mockito.never()).save(any(Activity.class));
    }

    @Test
    void addGeneratedActivitiesPersistsOrderedActivitiesForAnEmptyDay() {
        User owner = new User();
        owner.setId(1L);
        Trip trip = new Trip();
        trip.setId(7L);
        trip.setUser(owner);
        Itinerary itinerary = new Itinerary();
        itinerary.setId(5L);
        itinerary.setTrip(trip);

        when(itineraryRepository.findById(5L)).thenReturn(Optional.of(itinerary));
        when(activityRepository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        ActivityRequest first = activity("Museum", "09:00", "10:00");
        ActivityRequest second = activity("Lunch", "11:00", "12:00");

        var saved = activityService.addGeneratedActivities(7L, 5L, 1L, List.of(first, second));

        assertEquals(2, saved.size());
        assertEquals(1, saved.get(0).getSequenceNumber());
        assertEquals(2, saved.get(1).getSequenceNumber());
        assertEquals("Museum", saved.get(0).getName());
        assertEquals(5L, saved.get(0).getItineraryId());
        verify(activityRepository).saveAll(anyList());
    }

    @Test
    void addGeneratedActivitiesDoesNotOverwriteExistingActivities() {
        User owner = new User();
        owner.setId(1L);
        Trip trip = new Trip();
        trip.setId(7L);
        trip.setUser(owner);
        Itinerary itinerary = new Itinerary();
        itinerary.setId(5L);
        itinerary.setTrip(trip);
        itinerary.setActivities(List.of(new Activity()));
        when(itineraryRepository.findById(5L)).thenReturn(Optional.of(itinerary));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> activityService.addGeneratedActivities(
                        7L, 5L, 1L, List.of(activity("Museum", "09:00", "10:00"))));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(activityRepository, never()).saveAll(anyList());
    }

    private static ActivityRequest activity(String name, String startTime, String endTime) {
        ActivityRequest request = new ActivityRequest();
        request.setName(name);
        request.setStartTime(java.time.LocalTime.parse(startTime));
        request.setEndTime(java.time.LocalTime.parse(endTime));
        request.setVisitDurationMinutes(60);
        return request;
    }
}

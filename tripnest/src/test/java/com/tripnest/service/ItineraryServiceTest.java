package com.tripnest.service;

import com.tripnest.entity.Activity;
import com.tripnest.entity.Itinerary;
import com.tripnest.entity.Trip;
import com.tripnest.entity.User;
import com.tripnest.repository.ItineraryRepository;
import com.tripnest.repository.TripMemberRepository;
import com.tripnest.repository.TripRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ItineraryServiceTest {

    @Mock
    private ItineraryRepository itineraryRepository;

    @Mock
    private TripRepository tripRepository;

    @Mock
    private TripMemberRepository tripMemberRepository;

    @Mock
    private ActivityService activityService;

    @InjectMocks
    private ItineraryService itineraryService;

    @Test
    void generationContextContainsTripAndDayAndRequiresOwnerAccess() {
        User owner = new User();
        owner.setId(5L);
        Trip trip = new Trip();
        trip.setId(8L);
        trip.setDestination("Chennai, India");
        trip.setUser(owner);
        Itinerary itinerary = new Itinerary();
        itinerary.setId(12L);
        itinerary.setDayNumber(2);
        itinerary.setTrip(trip);

        when(tripRepository.findById(8L)).thenReturn(Optional.of(trip));
        when(itineraryRepository.findByIdAndTripId(12L, 8L)).thenReturn(Optional.of(itinerary));

        var context = itineraryService.getGenerationContext(8L, 12L, 5L);

        assertEquals("Chennai, India", context.destination());
        assertEquals(2, context.dayNumber());
    }

    @Test
    void generationContextRejectsDaysThatAlreadyHaveActivities() {
        User owner = new User();
        owner.setId(5L);
        Trip trip = new Trip();
        trip.setId(8L);
        trip.setUser(owner);
        Itinerary itinerary = new Itinerary();
        itinerary.setId(12L);
        itinerary.setTrip(trip);
        itinerary.setActivities(List.of(new Activity()));

        when(tripRepository.findById(8L)).thenReturn(Optional.of(trip));
        when(itineraryRepository.findByIdAndTripId(12L, 8L)).thenReturn(Optional.of(itinerary));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> itineraryService.getGenerationContext(8L, 12L, 5L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
    }

    @Test
    void generationContextRejectsUnauthorizedUsers() {
        User owner = new User();
        owner.setId(5L);
        Trip trip = new Trip();
        trip.setId(8L);
        trip.setUser(owner);
        when(tripRepository.findById(8L)).thenReturn(Optional.of(trip));
        when(tripMemberRepository.findByTripIdAndUserId(8L, 9L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> itineraryService.getGenerationContext(8L, 12L, 9L));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
    }
}

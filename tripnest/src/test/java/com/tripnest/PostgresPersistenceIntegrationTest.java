package com.tripnest;

import com.tripnest.dto.SavedPlaceRequest;
import com.tripnest.dto.TripRequest;
import com.tripnest.entity.Expense;
import com.tripnest.entity.ExpenseCategory;
import com.tripnest.service.DestinationService;
import com.tripnest.entity.Trip;
import com.tripnest.entity.User;
import com.tripnest.repository.ExpenseRepository;
import com.tripnest.repository.TripRepository;
import com.tripnest.repository.UserRepository;
import com.tripnest.service.SavedPlaceService;
import com.tripnest.service.TripService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@TestPropertySource(properties = "tripnest.app.jwtSecret=postgres-integration-test-secret-key")
@EnabledIfSystemProperty(named = "tripnest.postgres.integration", matches = "true")
@Transactional
class PostgresPersistenceIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private ExpenseRepository expenseRepository;

    @Autowired
    private TripService tripService;

    @Autowired
    private SavedPlaceService savedPlaceService;

    @Autowired
    private DestinationService destinationService;

    @Test
    void connectsToTripNestPostgresWithCurrentFlywaySchema() {
        assertEquals("tripnest_db", jdbcTemplate.queryForObject("SELECT current_database()", String.class));
        assertEquals("tripnest_app", jdbcTemplate.queryForObject("SELECT current_user", String.class));
        assertEquals("4", jdbcTemplate.queryForObject(
                "SELECT version FROM public.flyway_schema_history WHERE success = true "
                        + "ORDER BY installed_rank DESC LIMIT 1",
                String.class));
    }

    @Test
    void destinationSearchReturnsCuratedIndiaDestinationsFromPostgres() {
        var keralaDestinations = destinationService.searchDestinations("Kerala");
        assertTrue(keralaDestinations.stream()
                .anyMatch(destination -> "Munnar".equals(destination.getName())));
        var tamilNaduDestinations = destinationService.searchDestinations("Tamil Nadu");
        assertTrue(tamilNaduDestinations.stream()
                .anyMatch(destination -> "Ooty".equals(destination.getName())));
        assertEquals("Kerala", keralaDestinations.stream()
                .filter(destination -> "Munnar".equals(destination.getName()))
                .findFirst()
                .orElseThrow()
                .getState());
    }

    @Test
    void tripCrudPersistsAndEnforcesOwnership() {
        User owner = createUser();
        User otherUser = createUser();
        TripRequest request = tripRequest("Integration Trip");

        var created = tripService.createTrip(owner.getId(), request);
        assertEquals("Integration Trip", tripService.getTripById(created.getId(), owner.getId()).getTitle());

        TripRequest updatedRequest = tripRequest("Updated Integration Trip");
        var updated = tripService.updateTrip(created.getId(), owner.getId(), updatedRequest);
        assertEquals("Updated Integration Trip", updated.getTitle());
        assertEquals("Updated Integration Trip", tripService.getTripById(created.getId(), owner.getId()).getTitle());

        ResponseStatusException forbidden = assertThrows(
                ResponseStatusException.class,
                () -> tripService.getTripById(created.getId(), otherUser.getId()));
        assertEquals(403, forbidden.getStatusCode().value());
        assertThrows(ResponseStatusException.class,
                () -> tripService.deleteTrip(created.getId(), otherUser.getId()));
        assertEquals("Updated Integration Trip",
                tripService.getTripById(created.getId(), owner.getId()).getTitle());

        tripService.deleteTrip(created.getId(), owner.getId());
        assertThrows(ResponseStatusException.class,
                () -> tripService.getTripById(created.getId(), owner.getId()));
    }

    @Test
    void deletingTripAlsoDeletesItsExpenses() {
        User owner = createUser();
        User otherUser = createUser();
        var created = tripService.createTrip(owner.getId(), tripRequest("Trip with expenses"));
        Trip trip = tripRepository.findById(created.getId()).orElseThrow();

        Expense expense = new Expense();
        expense.setTrip(trip);
        expense.setUser(owner);
        expense.setCategory(ExpenseCategory.FOOD);
        expense.setAmount(new BigDecimal("25.00"));
        expense.setDescription("Integration test expense");
        expense.setExpenseDate(LocalDate.of(2030, 1, 10));
        expenseRepository.saveAndFlush(expense);

        assertEquals(1, expenseRepository.findByTripIdOrderByExpenseDateDesc(created.getId()).size());
        assertThrows(ResponseStatusException.class,
                () -> tripService.deleteTrip(created.getId(), otherUser.getId()));
        assertEquals(1, expenseRepository.findByTripIdOrderByExpenseDateDesc(created.getId()).size());

        tripService.deleteTrip(created.getId(), owner.getId());

        assertEquals(0, expenseRepository.findByTripIdOrderByExpenseDateDesc(created.getId()).size());
        assertThrows(ResponseStatusException.class,
                () -> tripService.getTripById(created.getId(), owner.getId()));
    }

    @Test
    void savedPlaceCrudPersistsAndIsScopedToItsOwner() {
        User owner = createUser();
        User otherUser = createUser();
        String providerId = "postgres-it:" + UUID.randomUUID();
        SavedPlaceRequest request = new SavedPlaceRequest(
                providerId,
                "Integration test place",
                "Temporary transaction-scoped test record",
                "test",
                13.08,
                80.28,
                null,
                "https://www.openstreetmap.org/");

        var created = savedPlaceService.save(owner.getId(), request);

        assertEquals(1, savedPlaceService.getSavedPlaces(owner.getId()).size());
        assertEquals(0, savedPlaceService.getSavedPlaces(otherUser.getId()).size());
        assertThrows(ResponseStatusException.class,
                () -> savedPlaceService.delete(created.id(), otherUser.getId()));
        assertEquals(1, savedPlaceService.getSavedPlaces(owner.getId()).size());

        savedPlaceService.delete(created.id(), owner.getId());
        assertEquals(0, savedPlaceService.getSavedPlaces(owner.getId()).size());
    }

    private User createUser() {
        String unique = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        return userRepository.saveAndFlush(
                new User("it-" + unique, "it-" + unique + "@example.test", "temporary-test-password"));
    }

    private static TripRequest tripRequest(String title) {
        TripRequest request = new TripRequest();
        request.setTitle(title);
        request.setDestination("TripNest integration test");
        request.setStartDate(LocalDate.of(2030, 1, 10));
        request.setEndDate(LocalDate.of(2030, 1, 12));
        request.setBudget(new BigDecimal("1000.00"));
        request.setNumberOfTravelers(1);
        return request;
    }
}

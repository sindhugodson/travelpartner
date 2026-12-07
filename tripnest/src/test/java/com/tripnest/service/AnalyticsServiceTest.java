package com.tripnest.service;

import com.tripnest.dto.AnalyticsResponse;
import com.tripnest.entity.Expense;
import com.tripnest.entity.ExpenseCategory;
import com.tripnest.entity.MemberStatus;
import com.tripnest.entity.Trip;
import com.tripnest.entity.TripStatus;
import com.tripnest.entity.User;
import com.tripnest.repository.ExpenseRepository;
import com.tripnest.repository.TripMemberRepository;
import com.tripnest.repository.TripRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AnalyticsServiceTest {

    @Mock
    private TripRepository tripRepository;

    @Mock
    private TripMemberRepository tripMemberRepository;

    @Mock
    private ExpenseRepository expenseRepository;

    @InjectMocks
    private AnalyticsService analyticsService;

    private User testUser;
    private Trip testTrip;
    private Expense testExpense;

    @BeforeEach
    void setUp() {
        testUser = new User();
        testUser.setId(1L);

        testTrip = new Trip();
        testTrip.setId(10L);
        testTrip.setTitle("Goa Beach Fun");
        testTrip.setDestination("Goa");
        testTrip.setBudget(BigDecimal.valueOf(1000.0));
        testTrip.setUser(testUser);

        testExpense = new Expense();
        testExpense.setId(100L);
        testExpense.setCategory(ExpenseCategory.TRANSPORTATION);
        testExpense.setAmount(BigDecimal.valueOf(250.0));
        testExpense.setExpenseDate(LocalDate.of(2026, 8, 15));
        testExpense.setTrip(testTrip);
    }

    @Test
    void testGetTravelerAnalytics_CalculatesCorrectAggregates() {
        when(tripRepository.findByUserIdOrderByStartDateDesc(1L)).thenReturn(List.of(testTrip));
        when(tripMemberRepository.findByUserIdAndStatus(1L, MemberStatus.ACCEPTED)).thenReturn(List.of());
        when(expenseRepository.findByTripIdOrderByExpenseDateDesc(10L)).thenReturn(List.of(testExpense));

        AnalyticsResponse response = analyticsService.getTravelerAnalytics(1L);

        assertNotNull(response);
        assertEquals(1, response.getTotalTrips());
        assertEquals(1000.0, response.getTotalBudgetAllocated());
        assertEquals(250.0, response.getTotalSpentAllTrips());
        assertTrue(response.getCategoryExpenses().containsKey("TRANSPORTATION"));
        assertEquals(250.0, response.getCategoryExpenses().get("TRANSPORTATION"));
        assertEquals(0, response.getCompletedTrips());
        assertEquals(0, response.getUpcomingTrips());
        assertEquals(0.0, response.getAverageTripDurationDays());
    }

    @Test
    void testGetTravelerAnalyticsCalculatesTripStatusAndAverageDurationFromDates() {
        LocalDate today = LocalDate.now();
        testTrip.setStartDate(today.minusDays(7));
        testTrip.setEndDate(today.minusDays(6));
        testTrip.setStatus(TripStatus.COMPLETED);

        Trip upcomingTrip = new Trip();
        upcomingTrip.setId(11L);
        upcomingTrip.setTitle("Planned Ooty trip");
        upcomingTrip.setDestination("Ooty");
        upcomingTrip.setStatus(TripStatus.PLANNED);
        upcomingTrip.setStartDate(today.plusDays(2));
        upcomingTrip.setEndDate(today.plusDays(5));

        Trip cancelledTrip = new Trip();
        cancelledTrip.setId(12L);
        cancelledTrip.setStatus(TripStatus.CANCELLED);
        cancelledTrip.setStartDate(today.plusDays(10));
        cancelledTrip.setEndDate(today.plusDays(14));

        when(tripRepository.findByUserIdOrderByStartDateDesc(1L))
                .thenReturn(List.of(testTrip, upcomingTrip, cancelledTrip));
        when(tripMemberRepository.findByUserIdAndStatus(1L, MemberStatus.ACCEPTED)).thenReturn(List.of());
        when(expenseRepository.findByTripIdOrderByExpenseDateDesc(anyLong())).thenReturn(List.of());

        AnalyticsResponse response = analyticsService.getTravelerAnalytics(1L);

        assertEquals(3, response.getTotalTrips());
        assertEquals(1, response.getCompletedTrips());
        assertEquals(1, response.getUpcomingTrips());
        assertEquals(3.0, response.getAverageTripDurationDays());
    }
}

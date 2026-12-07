package com.tripnest.controller;

import com.tripnest.dto.BudgetPlannerResponse;
import com.tripnest.security.services.UserDetailsImpl;
import com.tripnest.service.ExpenseService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/trips/{tripId}/budget/planner")
@RequiredArgsConstructor
public class BudgetPlannerController {

    private final ExpenseService expenseService;

    @GetMapping
    public ResponseEntity<BudgetPlannerResponse> getBudgetPlanner(
            @PathVariable Long tripId,
            @AuthenticationPrincipal UserDetailsImpl currentUser) {
        return ResponseEntity.ok(expenseService.getBudgetPlanner(tripId, currentUser.getId()));
    }
}

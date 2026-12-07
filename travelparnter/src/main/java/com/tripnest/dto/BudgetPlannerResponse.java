package com.tripnest.dto;

import com.tripnest.entity.BudgetCategory;

import java.math.BigDecimal;
import java.util.Map;

public record BudgetPlannerResponse(
        BigDecimal totalBudget,
        BigDecimal estimatedTotal,
        BigDecimal actualTotal,
        BigDecimal remainingBudget,
        BigDecimal forecastRemainingBudget,
        BigDecimal budgetPerTraveller,
        BigDecimal estimatedCostPerTraveller,
        BigDecimal actualCostPerTraveller,
        int estimatedActivityCount,
        Map<BudgetCategory, BudgetCategorySummary> categories) {
}

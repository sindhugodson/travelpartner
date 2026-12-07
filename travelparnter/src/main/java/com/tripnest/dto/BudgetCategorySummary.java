package com.tripnest.dto;

import java.math.BigDecimal;

public record BudgetCategorySummary(BigDecimal estimatedCost, BigDecimal actualCost) {
}

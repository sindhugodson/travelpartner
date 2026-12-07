import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BudgetOverview from './BudgetOverview';
import { getBudgetPlanner } from '../services/travelGuide.service';

vi.mock('../services/travelGuide.service', () => ({
  getBudgetPlanner: vi.fn(),
}));

const budget = {
  totalBudget: 1000,
  estimatedTotal: 800,
  actualTotal: 500,
  remainingBudget: 500,
  forecastRemainingBudget: 200,
  budgetPerTraveller: 500,
  estimatedCostPerTraveller: 400,
  actualCostPerTraveller: 250,
  estimatedActivityCount: 2,
  categories: {
    TRANSPORTATION: { actualCost: 100, estimatedCost: 200 },
    ACCOMMODATION: { actualCost: 150, estimatedCost: 250 },
    FOOD: { actualCost: 100, estimatedCost: 150 },
    ACTIVITIES: { actualCost: 100, estimatedCost: 100 },
    OTHER: { actualCost: 50, estimatedCost: 100 },
  },
};

describe('BudgetOverview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getBudgetPlanner.mockResolvedValue(budget);
  });

  it('renders all budget categories and server-calculated INR totals', async () => {
    render(<BudgetOverview tripId={42} />);

    expect(await screen.findByText('Budget per Traveller')).toBeInTheDocument();
    expect(screen.getByText('₹1,000.00')).toBeInTheDocument();
    expect(screen.getAllByText('₹500.00')).toHaveLength(3);
    for (const name of ['Transportation', 'Accommodation', 'Food', 'Activities', 'Other']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
    expect(getBudgetPlanner).toHaveBeenCalledWith(42);
  });

  it('rejects totals that do not match persisted category amounts', async () => {
    getBudgetPlanner.mockResolvedValueOnce({
      ...budget,
      actualTotal: 400,
    });
    render(<BudgetOverview tripId={42} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('The budget totals do not match the category breakdown.');
    expect(screen.queryByText('Budget per Traveller')).not.toBeInTheDocument();
  });

  it('rejects incomplete category data rather than displaying zero-shaped totals', async () => {
    getBudgetPlanner.mockResolvedValueOnce({
      ...budget,
      categories: { ...budget.categories, FOOD: null },
    });
    render(<BudgetOverview tripId={42} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('The budget service returned an incomplete category.');
  });
});

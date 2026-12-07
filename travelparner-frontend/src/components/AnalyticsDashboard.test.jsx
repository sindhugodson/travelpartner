import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AnalyticsDashboard from './AnalyticsDashboard';
import analyticsService from '../services/analytics.service';

vi.mock('chart.js', () => ({
  Chart: { register: vi.fn() },
  CategoryScale: {},
  LinearScale: {},
  BarElement: {},
  Title: {},
  Tooltip: {},
  Legend: {},
  ArcElement: {},
  PointElement: {},
  LineElement: {},
  Filler: { id: 'filler' },
}));

vi.mock('react-chartjs-2', () => ({
  Bar: () => null,
  Doughnut: () => null,
  Line: () => null,
}));

vi.mock('../services/analytics.service', () => ({
  default: { getUserAnalytics: vi.fn() },
}));

vi.mock('../context/ThemeContext', () => ({
  useTheme: () => ({ isDark: false }),
}));

vi.mock('./Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));

const analytics = {
  totalTrips: 3,
  completedTrips: 1,
  upcomingTrips: 1,
  averageTripDurationDays: 3.5,
  totalBudgetAllocated: 50000,
  totalSpentAllTrips: 12000,
  categoryExpenses: { FOOD: 12000 },
  monthlyExpenses: { '2026-11': 12000 },
  tripComparisons: [{ tripId: 1, tripTitle: 'Coast trip', budget: 50000, totalSpent: 12000 }],
  topDestinations: { Goa: 2, Ooty: 1 },
};

describe('AnalyticsDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows actual authenticated analytics and destination distribution', async () => {
    analyticsService.getUserAnalytics.mockResolvedValue({ data: analytics });
    render(<AnalyticsDashboard />);

    expect(await screen.findByText('Total planned budget')).toBeInTheDocument();
    expect(screen.getByText('₹50,000')).toBeInTheDocument();
    expect(screen.getByText('Completed trips').previousSibling).toHaveTextContent('1');
    expect(screen.getByText('Upcoming trips').previousSibling).toHaveTextContent('1');
    expect(screen.getByText('3.5 days')).toBeInTheDocument();
    expect(screen.getByLabelText('Destination distribution chart')).toBeInTheDocument();
  });

  it('shows true empty states without inserting fake chart values', async () => {
    analyticsService.getUserAnalytics.mockResolvedValue({
      data: {
        ...analytics,
        totalTrips: 0,
        completedTrips: 0,
        upcomingTrips: 0,
        averageTripDurationDays: 0,
        totalBudgetAllocated: 0,
        totalSpentAllTrips: 0,
        categoryExpenses: {},
        monthlyExpenses: {},
        tripComparisons: [],
        topDestinations: {},
      },
    });
    render(<AnalyticsDashboard />);

    expect(await screen.findByText('No categorized expenses have been recorded.')).toBeInTheDocument();
    expect(screen.getByText('No trips are available for comparison.')).toBeInTheDocument();
    expect(screen.getByText('No dated expenses have been recorded.')).toBeInTheDocument();
    expect(screen.getByText('No destinations are available yet.')).toBeInTheDocument();
    expect(screen.queryByText('Current Month')).not.toBeInTheDocument();
    expect(screen.queryByText('No Expenses Recorded')).not.toBeInTheDocument();
  });

  it('reports malformed analytics data and allows retry', async () => {
    analyticsService.getUserAnalytics
      .mockResolvedValueOnce({ data: { totalTrips: 1 } })
      .mockResolvedValueOnce({ data: analytics });
    render(<AnalyticsDashboard />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Analytics data is incomplete or invalid.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Total planned budget')).toBeInTheDocument();
  });
});

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import TripDetail from './TripDetail';
import { addItinerary, getItineraries, getTripById } from '../services/trip.service';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ currentUser: { id: 7, username: 'owner' } }),
}));

vi.mock('../services/trip.service', () => ({
  addItinerary: vi.fn(),
  deleteItinerary: vi.fn(),
  deleteTrip: vi.fn(),
  exportTripPdf: vi.fn(),
  generateShareToken: vi.fn(),
  getItineraries: vi.fn(),
  getTripById: vi.fn(),
}));

vi.mock('./Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));
vi.mock('./ItineraryDay', () => ({
  default: ({ day }) => <div>Day {day.dayNumber}: {day.activities?.length || 0} activities</div>,
}));
vi.mock('./BudgetOverview', () => ({
  default: ({ tripId }) => <div data-testid="budget-overview">Budget data for {tripId}</div>,
}));
vi.mock('./ExpenseList', () => ({ default: () => null }));
vi.mock('./ExpenseForm', () => ({ default: () => null }));
vi.mock('./TripMembers', () => ({ default: () => null }));
vi.mock('./GroupChat', () => ({ default: () => null }));
vi.mock('./DocumentManager', () => ({ default: () => null }));
vi.mock('./WeatherWidget', () => ({ default: () => null }));
vi.mock('./TripMap', () => ({
  default: ({ itineraries }) => <div data-testid="trip-map">{itineraries.length} itinerary days</div>,
}));
vi.mock('./TripTimeline', () => ({ default: () => null }));
vi.mock('./ExpenseSplits', () => ({ default: () => null }));

describe('TripDetail', () => {
  const firstDay = {
    id: 12,
    dayNumber: 1,
    date: '2027-02-10',
    notes: 'Arrive and explore.',
    activities: [{ id: 51, name: 'Botanical garden', activityType: 'SIGHTSEEING' }],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    getTripById.mockResolvedValue({
      id: 31,
      title: 'Hill country break',
      destination: 'Ooty, Tamil Nadu',
      startDate: '2027-02-10',
      endDate: '2027-02-13',
      durationDays: 4,
      numberOfTravelers: 3,
      budget: 45000,
      status: 'PLANNED',
      description: 'A few quiet days in the hills.',
      userId: 7,
      username: 'owner',
    });
    getItineraries.mockResolvedValue([firstDay]);
  });

  const renderTripDetail = () => render(
    <MemoryRouter initialEntries={['/trips/31']}>
      <Routes>
        <Route path="/trips/:id" element={<TripDetail />} />
      </Routes>
    </MemoryRouter>
  );

  it('shows trip overview, itinerary, map data, and a live budget summary', async () => {
    renderTripDetail();

    expect(await screen.findByRole('heading', { name: 'Hill country break' })).toBeInTheDocument();
    expect(screen.getByText('2027-02-10 → 2027-02-13')).toBeInTheDocument();
    expect(screen.getByTestId('budget-overview')).toHaveTextContent('Budget data for 31');

    fireEvent.click(screen.getByRole('button', { name: 'Itinerary' }));
    expect(screen.getByText('Day 1: 1 activities')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Map' }));
    expect(screen.getByTestId('trip-map')).toHaveTextContent('1 itinerary days');
  });

  it('adds an itinerary day through the authenticated trip API and refreshes the day list', async () => {
    getItineraries
      .mockResolvedValueOnce([firstDay])
      .mockResolvedValueOnce([firstDay, {
        id: 13,
        dayNumber: 2,
        date: '2027-02-11',
        activities: [],
      }]);
    addItinerary.mockResolvedValue({ id: 13 });
    renderTripDetail();
    await screen.findByRole('heading', { name: 'Hill country break' });

    fireEvent.click(screen.getByRole('button', { name: 'Itinerary' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add Day' }));
    fireEvent.change(screen.getByLabelText('Day Number *'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2027-02-11' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Day' }));

    await waitFor(() => expect(addItinerary).toHaveBeenCalledWith('31', {
      dayNumber: 2,
      date: '2027-02-11',
      notes: null,
    }));
    expect(await screen.findByText('Day 2: 0 activities')).toBeInTheDocument();
  });
});

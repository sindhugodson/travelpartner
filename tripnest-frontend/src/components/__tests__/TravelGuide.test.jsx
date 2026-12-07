import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router';
import TravelGuide from '../TravelGuide';
import { getRecommendations } from '../../services/travelGuide.service';
import { getTrips } from '../../services/trip.service';

vi.mock('../../services/travelGuide.service', () => ({
  getRecommendations: vi.fn(),
}));

vi.mock('../../services/trip.service', () => ({
  createTrip: vi.fn(),
  getTrips: vi.fn(),
}));

vi.mock('../../services/user.service', () => ({
  default: {
    toggleFavorite: vi.fn(),
  },
}));

vi.mock('../Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));
vi.mock('../AiAssistant', () => ({ default: () => <div data-testid="embedded-ai-assistant" /> }));

describe('TravelGuide', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getTrips.mockResolvedValue([]);
  });

  it('submits a destination-discovery request when no destination is selected', async () => {
    getRecommendations.mockResolvedValue({ recommendations: [] });
    render(
      <MemoryRouter>
        <TravelGuide />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/starting location/i), {
      target: { value: 'Hyderabad' },
    });
    fireEvent.change(screen.getByLabelText(/travel start date/i), {
      target: { value: '2027-01-10' },
    });
    fireEvent.change(screen.getByLabelText(/travel end date/i), {
      target: { value: '2027-01-14' },
    });
    fireEvent.click(screen.getByRole('button', { name: /find matching destinations/i }));

    await waitFor(() => {
      expect(getRecommendations).toHaveBeenCalledWith(
        expect.objectContaining({
          startingLocation: 'Hyderabad',
          destination: '',
          travellerCount: 1,
          destinationDiscovery: true,
        })
      );
    });
    expect(await screen.findByText(/no recommendations found/i)).toBeInTheDocument();
  });
});

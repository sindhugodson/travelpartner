import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach } from 'vitest';
import PublicTripView from './PublicTripView';
import { getPublicSharedTrip } from '../services/trip.service';

vi.mock('../services/trip.service', () => ({
  getPublicSharedTrip: vi.fn(),
}));

vi.mock('./TripMap', () => ({ default: () => null }));
vi.mock('./TripTimeline', () => ({ default: () => null }));
vi.mock('./WeatherWidget', () => ({ default: () => null }));

const renderSharedTrip = () =>
  render(
    <MemoryRouter initialEntries={['/trips/share/test-token']}>
      <Routes>
        <Route path="/trips/share/:token" element={<PublicTripView />} />
      </Routes>
    </MemoryRouter>
  );

describe('PublicTripView', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('identifies an invalid share token only for a not-found response', async () => {
    getPublicSharedTrip.mockRejectedValue({ response: { status: 404 } });

    renderSharedTrip();

    expect(await screen.findByRole('heading', { name: 'Trip Not Found' })).toBeInTheDocument();
    expect(screen.getByText('This shared trip link is invalid or has expired.')).toBeInTheDocument();
  });

  it('shows an availability error when the shared-trip API is unavailable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    getPublicSharedTrip.mockRejectedValue({ response: { status: 502 } });

    renderSharedTrip();

    expect(await screen.findByRole('heading', { name: 'Unable to Load Trip' })).toBeInTheDocument();
    expect(screen.getByText('Unable to load this shared trip right now. Please try again later.'))
      .toBeInTheDocument();
    expect(screen.queryByText('This shared trip link is invalid or has expired.')).not.toBeInTheDocument();
  });
});

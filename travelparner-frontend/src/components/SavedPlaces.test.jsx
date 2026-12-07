import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SavedPlaces from './SavedPlaces';
import { getSavedPlaces, removeSavedPlace } from '../services/travelGuide.service';

vi.mock('../services/travelGuide.service', () => ({
  getSavedPlaces: vi.fn(),
  removeSavedPlace: vi.fn(),
}));

vi.mock('./Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));

const savedPlace = {
  id: 21,
  name: 'Marina Beach',
  category: 'Beach',
  description: 'A real place saved from the map search.',
  latitude: 13.0500,
  longitude: 80.2824,
  imageUrl: 'https://images.example.test/marina.jpg',
  providerUrl: 'https://www.openstreetmap.org/node/21',
  createdAt: '2026-12-01T10:00:00',
};

const renderPage = () => render(
  <MemoryRouter>
    <SavedPlaces />
  </MemoryRouter>,
);

describe('SavedPlaces', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSavedPlaces.mockResolvedValue([savedPlace]);
    removeSavedPlace.mockResolvedValue({});
  });

  it('shows saved place data, opens details, and links to the source and map', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Marina Beach' })).toBeInTheDocument();
    expect(screen.getByAltText('Marina Beach')).toHaveAttribute('src', savedPlace.imageUrl);
    expect(screen.getByText(savedPlace.description)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Navigate to Marina Beach on the map' }))
      .toHaveAttribute('href', expect.stringContaining('mlat=13.05'));

    fireEvent.click(screen.getByRole('button', { name: 'Place details' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('13.05, 80.2824');
    expect(screen.getByRole('link', { name: 'Source details' })).toHaveAttribute('href', savedPlace.providerUrl);
    expect(screen.getByRole('link', { name: 'Explore places' })).toHaveAttribute('href', '/places?q=Marina%20Beach');
  });

  it('removes a place only after the backend confirms deletion', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Marina Beach' });

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));

    await waitFor(() => expect(removeSavedPlace).toHaveBeenCalledWith(savedPlace.id));
    expect(await screen.findByText('You have not saved any places yet.')).toBeInTheDocument();
  });

  it('shows loading errors and retries the authenticated request', async () => {
    getSavedPlaces
      .mockRejectedValueOnce(new Error('Saved places are unavailable.'))
      .mockResolvedValueOnce([]);
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Saved places are unavailable.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('You have not saved any places yet.')).toBeInTheDocument();
    expect(getSavedPlaces).toHaveBeenCalledTimes(2);
  });
});

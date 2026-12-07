import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router';
import PlaceExplorer from '../PlaceExplorer';
import {
  getSavedPlaces,
  removeSavedPlace,
  savePlace,
  searchPlaces,
} from '../../services/travelGuide.service';

vi.mock('../../services/travelGuide.service', () => ({
  getSavedPlaces: vi.fn(),
  removeSavedPlace: vi.fn(),
  searchPlaces: vi.fn(),
  savePlace: vi.fn(),
}));

vi.mock('../Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));

vi.mock('../TripMap', () => ({
  default: ({ places = [], selectedPlace, onPlaceSelect }) => (
    <div
      data-testid="selected-place-map"
      data-latitude={selectedPlace?.latitude ?? ''}
      data-longitude={selectedPlace?.longitude ?? ''}
      data-place-count={places.length}
    >
      {places.map((mapPlace) => (
        <button key={mapPlace.providerPlaceId} type="button" onClick={() => onPlaceSelect(mapPlace)}>
          Map marker {mapPlace.name}
        </button>
      ))}
    </div>
  ),
}));

const place = {
  providerPlaceId: 'relation:1766358',
  name: 'Chennai',
  address: 'Chennai, Tamil Nadu, India',
  category: 'administrative',
  latitude: 13.0800915,
  longitude: 80.2807978,
  sourceUrl: 'https://www.openstreetmap.org/relation/1766358',
};

describe('PlaceExplorer', () => {
  const renderExplorer = (initialEntry = '/places') => render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <PlaceExplorer />
    </MemoryRouter>,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    getSavedPlaces.mockResolvedValue([]);
    removeSavedPlace.mockResolvedValue({});
  });

  it('searches with q, displays API results, and selects a place for the map', async () => {
    searchPlaces.mockResolvedValue([place]);
    savePlace.mockResolvedValue({ id: 21 });
    renderExplorer('/places?q=Chennai');

    expect(screen.getByLabelText(/place or destination/i)).toHaveValue('Chennai');
    fireEvent.click(screen.getByRole('button', { name: /^search$/i }));

    expect(await screen.findByRole('heading', { name: 'Chennai' })).toBeInTheDocument();
    expect(searchPlaces).toHaveBeenCalledWith({ q: 'Chennai' });
    expect(screen.getByText('Chennai, Tamil Nadu, India')).toBeInTheDocument();
    expect(screen.getByText('Coordinates: 13.08009, 80.28080')).toBeInTheDocument();
    expect(screen.getByTestId('selected-place-map')).toHaveAttribute('data-place-count', '1');

    fireEvent.click(screen.getByRole('button', { name: /show on map/i }));

    expect(screen.getByTestId('selected-place-map')).toHaveAttribute('data-latitude', '13.0800915');
    expect(screen.getByTestId('selected-place-map')).toHaveAttribute('data-longitude', '80.2807978');
    expect(screen.getByRole('button', { name: /selected on map/i })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: /save place/i }));
    expect(await screen.findByText(/saved to your places/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /unsave place/i }));
    await waitFor(() => expect(removeSavedPlace).toHaveBeenCalledWith(21));
    expect(await screen.findByRole('button', { name: /save place/i })).toBeInTheDocument();
  });

  it('loads saved state and allows a map marker to select its place', async () => {
    getSavedPlaces.mockResolvedValue([{ id: 88, providerPlaceId: place.providerPlaceId }]);
    searchPlaces.mockResolvedValue([place]);
    renderExplorer();

    fireEvent.change(screen.getByLabelText(/place or destination/i), {
      target: { value: 'Chennai' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^search$/i }));

    expect(await screen.findByRole('button', { name: /unsave place/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /map marker chennai/i }));
    expect(screen.getByRole('button', { name: /selected on map/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows loading, empty-result, and error states', async () => {
    let resolveSearch;
    searchPlaces.mockReturnValue(new Promise((resolve) => {
      resolveSearch = resolve;
    }));
    renderExplorer();

    fireEvent.change(screen.getByLabelText(/place or destination/i), {
      target: { value: 'No match' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^search$/i }));
    expect(screen.getAllByRole('status').map((status) => status.textContent).join(' '))
      .toMatch(/searching openstreetmap/i);

    await act(async () => resolveSearch([]));
    expect(await screen.findByText(/no places found/i)).toBeInTheDocument();

    searchPlaces.mockRejectedValueOnce({ response: { data: { message: 'Search unavailable' } } });
    fireEvent.click(screen.getByRole('button', { name: /^search$/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Search unavailable');
    });
  });
});

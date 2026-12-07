import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import TripMap from '../TripMap';

const { mapApi } = vi.hoisted(() => ({
  mapApi: { setView: vi.fn(), fitBounds: vi.fn() },
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="leaflet-map">{children}</div>,
  CircleMarker: ({ center, eventHandlers, pathOptions, children }) => (
    <div
      data-testid="place-marker"
      data-latitude={center[0]}
      data-longitude={center[1]}
      data-fill-color={pathOptions.fillColor}
    >
      <button type="button" onClick={eventHandlers.click}>
        Marker {center[0]}, {center[1]}
      </button>
      {children}
    </div>
  ),
  Marker: () => null,
  Polyline: () => null,
  Popup: ({ children }) => <div>{children}</div>,
  TileLayer: () => null,
  useMap: () => mapApi,
}));

vi.mock('leaflet', () => ({
  default: {
    Icon: { Default: { prototype: {}, mergeOptions: vi.fn() } },
    divIcon: vi.fn(),
    latLngBounds: vi.fn((coordinates) => coordinates),
  },
}));

const places = [
  {
    providerPlaceId: 'relation:1766358',
    name: 'Chennai',
    address: 'Chennai, Tamil Nadu, India',
    category: 'administrative',
    latitude: 13.0800915,
    longitude: 80.2807978,
    sourceUrl: 'https://www.openstreetmap.org/relation/1766358',
  },
  {
    providerPlaceId: 'node:100',
    name: 'Ooty',
    address: 'Ooty, Tamil Nadu, India',
    category: 'town',
    latitude: 11.4126769,
    longitude: 76.7030504,
    sourceUrl: 'https://www.openstreetmap.org/node/100',
  },
];

function MapHarness() {
  const [selectedPlace, setSelectedPlace] = useState(null);
  return (
    <TripMap
      places={places}
      selectedPlace={selectedPlace}
      onPlaceSelect={setSelectedPlace}
      showSearch={false}
      showEmptyMessage={false}
    />
  );
}

describe('TripMap place results', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fits all result coordinates and centers/highlights a clicked place', async () => {
    render(<MapHarness />);

    expect(screen.getAllByTestId('place-marker')).toHaveLength(2);
    expect(screen.getByText('Coordinates: 13.08009, 80.28080')).toBeInTheDocument();
    await waitFor(() => {
      expect(mapApi.fitBounds).toHaveBeenCalledWith(
        [[13.0800915, 80.2807978], [11.4126769, 76.7030504]],
        { padding: [32, 32], maxZoom: 13, animate: true },
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'Marker 11.4126769, 76.7030504' }));

    expect(screen.getAllByTestId('place-marker')[1]).toHaveAttribute('data-fill-color', '#dc6a3d');
    await waitFor(() => {
      expect(mapApi.setView).toHaveBeenCalledWith([11.4126769, 76.7030504], 14, { animate: true });
    });
  });
});

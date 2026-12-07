import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import TravelGuide from './TravelGuide';
import { getRecommendations, searchPlaces } from '../services/travelGuide.service';
import { createTrip, getTrips } from '../services/trip.service';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
}));

vi.mock('react-router', () => ({
  useNavigate: () => mocks.navigate,
}));

vi.mock('./Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));
vi.mock('./AiAssistant', () => ({
  default: ({ selectedTrip, planningContext }) => (
    <div
      data-testid="embedded-ai-assistant"
      data-trip-id={selectedTrip?.id || ''}
      data-destination={planningContext.destination}
    >
      {planningContext.interests.join(', ')}
    </div>
  ),
}));
vi.mock('../services/travelGuide.service', () => ({
  getRecommendations: vi.fn(),
  searchPlaces: vi.fn(),
}));
vi.mock('../services/trip.service', () => ({
  createTrip: vi.fn(),
  getTrips: vi.fn(),
}));
vi.mock('../services/user.service', () => ({
  default: { toggleFavorite: vi.fn() },
}));

describe('TravelGuide', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getTrips.mockResolvedValue([]);
  });

  const submitSearch = () => {
    fireEvent.change(screen.getByLabelText('Starting location'), {
      target: { value: 'London' },
    });
    fireEvent.change(screen.getByLabelText('Travel start date'), {
      target: { value: '2026-08-01' },
    });
    fireEvent.change(screen.getByLabelText('Travel end date'), {
      target: { value: '2026-08-04' },
    });
    fireEvent.submit(document.getElementById('travel-guide-form'));
  };

  it('displays the backend-generated local AI overview with real recommendations', async () => {
    getRecommendations.mockResolvedValue({
      recommendations: [{
        id: 8,
        name: 'Paris',
        country: 'France',
        description: 'Recorded destination description',
      }],
      dataNotes: [],
      aiSummary: 'Paris matches the trip dates and recorded culture interests.',
    });
    render(<TravelGuide />);

    submitSearch();

    expect(await screen.findByText('Paris matches the trip dates and recorded culture interests.'))
      .toBeInTheDocument();
    expect(screen.getByText('Paris')).toBeInTheDocument();
  });

  it('keeps catalogue recommendations and explains when the local AI fallback is used', async () => {
    getRecommendations.mockResolvedValue({
      recommendations: [{
        id: 8,
        name: 'Paris',
        country: 'France',
        description: 'Recorded destination description',
      }],
      dataNotes: [
        'Local AI is unavailable. These recommendations are filtered from TripNest destination records and are not AI-generated.',
      ],
      aiSummary: null,
    });
    render(<TravelGuide />);

    submitSearch();

    expect(await screen.findByRole('note')).toHaveTextContent('not AI-generated');
    expect(screen.getByText('Recommended for you')).toBeInTheDocument();
    expect(screen.getByText('Paris')).toBeInTheDocument();
    expect(screen.queryByText('AI travel overview')).not.toBeInTheDocument();
  });

  it('searches only on request, lets the user select a result, and submits its coordinates', async () => {
    searchPlaces.mockResolvedValue([{
      providerPlaceId: 'node:1',
      name: 'Thangachimadam',
      address: 'Thangachimadam, Rameswaram, Ramanathapuram, Tamil Nadu, India',
      latitude: 9.2854376,
      longitude: 79.2497384,
    }]);
    getRecommendations.mockResolvedValue({ recommendations: [] });
    render(<TravelGuide />);

    fireEvent.change(screen.getByLabelText('Starting location'), {
      target: { value: 'Thangachimadam, Ramanathapuram, Tamil Nadu, India' },
    });
    expect(searchPlaces).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /search locations/i }));
    expect(await screen.findByText('Thangachimadam')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Thangachimadam/ }));

    fireEvent.change(screen.getByLabelText('Travel start date'), {
      target: { value: '2027-01-10' },
    });
    fireEvent.change(screen.getByLabelText('Travel end date'), {
      target: { value: '2027-01-14' },
    });
    fireEvent.change(screen.getByLabelText(/maximum distance/i), {
      target: { value: '500' },
    });
    fireEvent.submit(document.getElementById('travel-guide-form'));

    await waitFor(() => {
      expect(getRecommendations).toHaveBeenCalledWith(
        expect.objectContaining({
          startingLocation: 'Thangachimadam, Ramanathapuram, Tamil Nadu, India',
          startingLatitude: 9.2854376,
          startingLongitude: 79.2497384,
          maxDistanceKm: 500,
        })
      );
    });
    expect(searchPlaces).toHaveBeenCalledTimes(1);
  });

  it('ignores location results after the search query changes', async () => {
    let resolveSearch;
    searchPlaces.mockReturnValueOnce(new Promise((resolve) => {
      resolveSearch = resolve;
    }));
    render(<TravelGuide />);

    fireEvent.change(screen.getByLabelText('Starting location'), {
      target: { value: 'Thangachimadam' },
    });
    fireEvent.click(screen.getByRole('button', { name: /search locations/i }));
    fireEvent.change(screen.getByLabelText('Starting location'), {
      target: { value: 'Chennai' },
    });

    await act(async () => {
      resolveSearch([{
        providerPlaceId: 'node:1',
        name: 'Thangachimadam',
        address: 'Thangachimadam, Tamil Nadu, India',
        latitude: 9.2854376,
        longitude: 79.2497384,
      }]);
    });

    expect(screen.queryByRole('button', { name: /Thangachimadam/ })).not.toBeInTheDocument();
    expect(searchPlaces).toHaveBeenCalledTimes(1);
  });

  it('requires a selected location for distance filtering and clears coordinates after edits', async () => {
    searchPlaces.mockResolvedValue([{
      providerPlaceId: 'node:2',
      name: 'Chennai',
      address: 'Chennai, Tamil Nadu, India',
      latitude: 13.0800915,
      longitude: 80.2807978,
    }]);
    render(<TravelGuide />);

    fireEvent.change(screen.getByLabelText('Starting location'), {
      target: { value: 'Chennai, Tamil Nadu' },
    });
    fireEvent.click(screen.getByRole('button', { name: /search locations/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Chennai/ }));
    fireEvent.change(screen.getByLabelText('Starting location'), {
      target: { value: 'Madurai, Tamil Nadu' },
    });
    fireEvent.change(screen.getByLabelText('Travel start date'), {
      target: { value: '2027-01-10' },
    });
    fireEvent.change(screen.getByLabelText('Travel end date'), {
      target: { value: '2027-01-14' },
    });
    fireEvent.change(screen.getByLabelText(/maximum distance/i), {
      target: { value: '500' },
    });
    fireEvent.submit(document.getElementById('travel-guide-form'));

    expect(await screen.findByRole('alert')).toHaveTextContent(/select a starting location/i);
    expect(getRecommendations).not.toHaveBeenCalled();
  });

  it('shows empty-result and network errors without sending recommendations', async () => {
    searchPlaces.mockResolvedValueOnce([]);
    render(<TravelGuide />);

    fireEvent.change(screen.getByLabelText('Starting location'), {
      target: { value: 'Qzxvinvalidlocation987654, Nowhere' },
    });
    fireEvent.click(screen.getByRole('button', { name: /search locations/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/no matching locations found/i);

    searchPlaces.mockRejectedValueOnce({ response: { data: { message: 'Place search is temporarily unavailable' } } });
    fireEvent.click(screen.getByRole('button', { name: /search locations/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/temporarily unavailable/i);
    expect(getRecommendations).not.toHaveBeenCalled();
  });

  it('validates maximum-distance bounds before submitting', async () => {
    render(<TravelGuide />);
    fireEvent.change(screen.getByLabelText('Starting location'), {
      target: { value: 'Ooty' },
    });
    fireEvent.change(screen.getByLabelText('Travel start date'), {
      target: { value: '2027-01-10' },
    });
    fireEvent.change(screen.getByLabelText('Travel end date'), {
      target: { value: '2027-01-14' },
    });
    fireEvent.change(screen.getByLabelText(/maximum distance/i), {
      target: { value: '20001' },
    });
    fireEvent.submit(document.getElementById('travel-guide-form'));

    expect(await screen.findByRole('alert')).toHaveTextContent(/between 1 and 20000 km/i);
    expect(getRecommendations).not.toHaveBeenCalled();
  });

  it('passes selected trip details and current form preferences into the chat', async () => {
    getTrips.mockResolvedValue([{
      id: 42,
      title: 'Ooty weekend',
      destination: 'Ooty, Tamil Nadu',
      startDate: '2027-02-10',
      endDate: '2027-02-13',
      numberOfTravelers: 3,
      budget: 45000,
    }]);
    render(<TravelGuide />);

    fireEvent.change(await screen.findByLabelText(/use an existing trip/i), {
      target: { value: '42' },
    });

    expect(screen.getByLabelText(/destination/i)).toHaveValue('Ooty, Tamil Nadu');
    expect(screen.getByLabelText(/travel start date/i)).toHaveValue('2027-02-10');
    expect(screen.getByLabelText(/travellers/i)).toHaveValue(3);

    fireEvent.change(screen.getByLabelText(/interests/i), {
      target: { value: 'tea gardens, hiking' },
    });
    expect(screen.getByTestId('embedded-ai-assistant')).toHaveAttribute('data-trip-id', '42');
    expect(screen.getByTestId('embedded-ai-assistant')).toHaveAttribute(
      'data-destination',
      'Ooty, Tamil Nadu',
    );
    expect(screen.getByTestId('embedded-ai-assistant')).toHaveTextContent('tea gardens, hiking');
  });
});

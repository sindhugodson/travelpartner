import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router';
import Destinations from './Destinations';
import { getDestinations, searchDestinations } from '../services/trip.service';
import userService from '../services/user.service';

vi.mock('./Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));
vi.mock('./WeatherWidget', () => ({ default: () => <div>Weather</div> }));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ currentUser: null }),
}));
vi.mock('../services/trip.service', () => ({
  getDestinations: vi.fn(),
  searchDestinations: vi.fn(),
}));
vi.mock('../services/user.service', () => ({
  default: {
    getFavorites: vi.fn(),
    toggleFavorite: vi.fn(),
  },
}));

describe('Destinations', () => {
  const renderDestinations = (initialEntry = '/destinations') => render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Destinations />
    </MemoryRouter>,
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('clears a failed search message when a later real search succeeds', async () => {
    getDestinations.mockResolvedValue([]);
    searchDestinations
      .mockRejectedValueOnce({ response: { data: { message: 'Search unavailable' } } })
      .mockResolvedValueOnce([{ id: 2, name: 'Chennai', country: 'India' }]);

    renderDestinations();
    const search = screen.getByRole('searchbox', { name: /search destinations/i });
    fireEvent.change(search, { target: { value: 'Chennai' } });

    expect(await screen.findByRole('alert')).toHaveTextContent('Search unavailable');
    fireEvent.change(search, { target: { value: 'Chennai, India' } });

    expect(await screen.findByText('Chennai')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(searchDestinations).toHaveBeenLastCalledWith('Chennai, India');
  });

  it('does not silently attempt to save favourites for a signed-out visitor', async () => {
    getDestinations.mockResolvedValue([{ id: 1, name: 'Kyoto', country: 'Japan' }]);
    renderDestinations();

    const favouriteButton = await screen.findByTitle('Bookmark Favorite');
    fireEvent.click(favouriteButton);

    expect(await screen.findByRole('alert')).toHaveTextContent('Sign in to save destination favourites.');
    expect(userService.getFavorites).not.toHaveBeenCalled();
    expect(userService.toggleFavorite).not.toHaveBeenCalled();
  });

  it('displays the image URL supplied by the destination API without fabricating a fallback', async () => {
    getDestinations.mockResolvedValue([{
      id: 3,
      name: 'Tokyo',
      country: 'Japan',
      state: 'Tokyo',
      imageUrl: 'https://images.example.test/tokyo.jpg',
      imageAttribution: 'Photographer (CC BY 4.0)',
      imageSourceUrl: 'https://commons.wikimedia.org/example',
    }]);
    renderDestinations();

    const image = await screen.findByRole('img', { name: 'Tokyo, Japan' });
    expect(image).toHaveAttribute('src', 'https://images.example.test/tokyo.jpg');
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByText('Photographer (CC BY 4.0)')).toHaveAttribute(
      'href',
      'https://commons.wikimedia.org/example',
    );
    expect(screen.getByRole('link', { name: 'Explore details for Tokyo' }))
      .toHaveAttribute('href', '/destinations/3');
  });

  it('filters backend destinations by state, country, and category and can clear all filters', async () => {
    getDestinations.mockResolvedValue([
      {
        id: 1,
        name: 'Munnar',
        state: 'Kerala',
        country: 'India',
        categories: 'nature, heritage',
        imageUrl: 'https://images.example.test/munnar.jpg',
      },
      {
        id: 2,
        name: 'Chennai',
        state: 'Tamil Nadu',
        country: 'India',
        categories: 'city, coast',
        imageUrl: 'https://images.example.test/chennai.jpg',
      },
      {
        id: 3,
        name: 'Kyoto',
        state: 'Kyoto',
        country: 'Japan',
        categories: 'heritage, culture',
        imageUrl: 'https://images.example.test/kyoto.jpg',
      },
    ]);
    renderDestinations();

    await screen.findByRole('heading', { name: 'Munnar' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by state' }), {
      target: { value: 'Tamil Nadu' },
    });
    expect(document.querySelectorAll('.dest-card')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Chennai' })).toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by country' }), {
      target: { value: 'Japan' },
    });
    expect(screen.getByText('No destinations found')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by state' }), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by category' }), {
      target: { value: 'heritage' },
    });
    expect(document.querySelectorAll('.dest-card')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Kyoto' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }));
    await waitFor(() => expect(document.querySelectorAll('.dest-card')).toHaveLength(3));
    expect(screen.getByRole('combobox', { name: 'Filter by country' })).toHaveValue('');
  });

  it('restores a dashboard destination query from the URL and sends it to the search API', async () => {
    getDestinations.mockResolvedValue([
      { id: 1, name: 'Kerala', state: 'Kerala', country: 'India' },
    ]);
    searchDestinations.mockResolvedValue([
      { id: 1, name: 'Kerala', state: 'Kerala', country: 'India' },
    ]);
    renderDestinations('/destinations?q=Kerala');

    expect(screen.getByRole('searchbox', { name: /search destinations/i })).toHaveValue('Kerala');
    expect(await screen.findByRole('heading', { name: 'Kerala' })).toBeInTheDocument();
    await waitFor(() => expect(searchDestinations).toHaveBeenCalledWith('Kerala'));
  });
});

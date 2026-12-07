import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Dashboard from './Dashboard';
import { getDestinations, getTripStats, getTrips } from '../services/trip.service';
import { getSavedPlaces } from '../services/travelGuide.service';

const mocks = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('react-router', () => ({
  Link: ({ children, to, ...props }) => <a href={to} {...props}>{children}</a>,
  useNavigate: () => mocks.navigate,
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ currentUser: { username: 'trip-planner' } }),
}));

vi.mock('./Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));

vi.mock('../services/trip.service', () => ({
  getDestinations: vi.fn(),
  getTripStats: vi.fn(),
  getTrips: vi.fn(),
}));

vi.mock('../services/travelGuide.service', () => ({
  getSavedPlaces: vi.fn(),
}));

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getDestinations.mockResolvedValue([]);
  });

  it('shows successful data when another dashboard request fails', async () => {
    getTripStats.mockResolvedValue({
      totalTrips: 2,
      plannedTrips: 1,
      ongoingTrips: 1,
      completedTrips: 0,
    });
    getTrips.mockRejectedValue(new Error('Trips unavailable'));
    getSavedPlaces.mockResolvedValue([{ id: 1 }, { id: 2 }]);

    render(<Dashboard />);

    expect(await screen.findByRole('alert')).toHaveTextContent('trips');
    expect(screen.getAllByText('2', { selector: '.stat-number' })).toHaveLength(2);
    expect(screen.getByText('1', { selector: '.stat-number' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Saved places' })).toBeInTheDocument();
    expect(screen.queryByText('No trips yet')).not.toBeInTheDocument();
  });

  it('shows an empty state only after the trips request succeeds with no results', async () => {
    getTripStats.mockResolvedValue({
      totalTrips: 0,
      plannedTrips: 0,
      ongoingTrips: 0,
      completedTrips: 0,
    });
    getTrips.mockResolvedValue([]);
    getSavedPlaces.mockResolvedValue([]);

    render(<Dashboard />);

    await waitFor(() => expect(screen.getByText('No trips yet')).toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Saved places' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('uses backend destinations, upcoming trips, and saved places throughout the dashboard', async () => {
    getTripStats.mockResolvedValue({
      totalTrips: 2,
      plannedTrips: 1,
      ongoingTrips: 0,
      completedTrips: 1,
    });
    getTrips.mockResolvedValue([
      {
        id: 21,
        title: 'Coastal weekend',
        destination: 'Chennai, India',
        startDate: '2999-02-10',
        endDate: '2999-02-12',
        status: 'PLANNED',
      },
      {
        id: 20,
        title: 'Hill break',
        destination: 'Ooty, India',
        startDate: '2000-02-10',
        endDate: '2000-02-12',
        status: 'COMPLETED',
      },
    ]);
    getSavedPlaces.mockResolvedValue([
      { id: 8, name: 'Marina Beach', category: 'Beach' },
    ]);
    getDestinations.mockResolvedValue([
      {
        id: 3,
        name: 'Kerala',
        state: 'Kerala',
        country: 'India',
        description: 'Backwaters and hill country.',
        categories: 'nature, coast',
        imageUrl: 'https://images.example.test/kerala.jpg',
      },
    ]);

    render(<Dashboard />);

    expect(await screen.findByRole('heading', { name: 'Recommended destinations' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Upcoming trips' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Recent trips' })).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Kerala, India' })).toHaveLength(2);
    expect(screen.getAllByText('Coastal weekend')).toHaveLength(2);
    expect(screen.getByText('Hill break')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Marina Beach/ })).toHaveAttribute(
      'href',
      '/places?q=Marina%20Beach',
    );

    fireEvent.change(screen.getByRole('textbox', { name: 'Search destinations' }), {
      target: { value: 'Kerala' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(mocks.navigate).toHaveBeenCalledWith('/destinations?q=Kerala');
  });
});

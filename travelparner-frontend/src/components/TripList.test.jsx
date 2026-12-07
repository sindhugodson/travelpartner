import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import TripList from './TripList';
import { deleteTrip, getDestinations, getTrips } from '../services/trip.service';

const authState = vi.hoisted(() => ({ user: { id: 7, username: 'owner' } }));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ currentUser: authState.user }),
}));

vi.mock('./Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));

vi.mock('../services/trip.service', () => ({
  deleteTrip: vi.fn(),
  getDestinations: vi.fn(),
  getTrips: vi.fn(),
}));

describe('TripList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.user = { id: 7, username: 'owner' };
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    getTrips.mockResolvedValue([{
      id: 31,
      title: 'Hill country break',
      destination: 'Ooty, Tamil Nadu, India',
      startDate: '2027-02-10',
      endDate: '2027-02-13',
      durationDays: 4,
      numberOfTravelers: 3,
      budget: 45000,
      status: 'PLANNED',
      description: 'A few quiet days in the hills.',
      userId: 7,
    }]);
    getDestinations.mockResolvedValue([{
      id: 5,
      name: 'Ooty',
      state: 'Tamil Nadu',
      country: 'India',
      imageUrl: 'https://images.example.test/ooty.jpg',
    }]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows destination photography, trip details, and owner actions from backend data', async () => {
    render(<MemoryRouter><TripList /></MemoryRouter>);

    expect(await screen.findByRole('img', { name: 'Ooty, India' }))
      .toHaveAttribute('src', 'https://images.example.test/ooty.jpg');
    expect(screen.getByText(
      (_, element) => element?.textContent?.replace(/\s+/g, ' ').trim() === 'Dates: 2027-02-10 → 2027-02-13',
      { selector: 'span' },
    )).toBeInTheDocument();
    expect(screen.getByText('3 travellers')).toBeInTheDocument();
    expect(screen.getByText('Budget: ₹45,000')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View details' }))
      .toHaveAttribute('href', '/trips/31');
    expect(screen.getByRole('link', { name: 'Edit trip' }))
      .toHaveAttribute('href', '/trips/31/edit');
    expect(screen.getByRole('button', { name: 'Delete trip' })).toBeInTheDocument();
  });

  it('hides edit and delete controls for a collaborator and deletes only after confirmation', async () => {
    getTrips.mockResolvedValueOnce([
      {
        id: 31,
        title: 'Hill country break',
        destination: 'Ooty, Tamil Nadu, India',
        startDate: '2027-02-10',
        endDate: '2027-02-13',
        durationDays: 4,
        numberOfTravelers: 3,
        budget: 45000,
        status: 'PLANNED',
        userId: 7,
      },
      {
        id: 32,
        title: 'Shared beach trip',
        destination: 'Goa, India',
        startDate: '2027-03-01',
        endDate: '2027-03-04',
        durationDays: 4,
        numberOfTravelers: 2,
        budget: 20000,
        status: 'ONGOING',
        userId: 8,
      },
    ]);
    deleteTrip.mockResolvedValue(undefined);
    render(<MemoryRouter><TripList /></MemoryRouter>);

    await screen.findAllByRole('link', { name: 'View details' });
    expect(screen.getByRole('link', { name: 'Edit trip' })).toHaveAttribute('href', '/trips/31/edit');
    expect(document.getElementById('edit-trip-32')).not.toBeInTheDocument();
    expect(document.getElementById('delete-trip-32')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete trip' }));
    await waitFor(() => expect(deleteTrip).toHaveBeenCalledWith(31));
    expect(window.confirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByText('Hill country break')).not.toBeInTheDocument());
  });
});

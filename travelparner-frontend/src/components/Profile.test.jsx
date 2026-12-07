import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Profile from './Profile';
import userService from '../services/user.service';

const authActions = vi.hoisted(() => ({
  updateCurrentUser: vi.fn(),
  logout: vi.fn(),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ ...authActions, currentUser: { id: 8, username: 'traveler' } }),
}));

vi.mock('../services/user.service', () => ({
  default: {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
  },
}));

vi.mock('./Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));

const profile = {
  id: 8,
  username: 'traveler',
  email: 'traveler@example.test',
  firstName: 'Taylor',
  lastName: 'Traveler',
  phone: '+911234567890',
  bio: 'Loves long walks.',
  avatarUrl: '',
  travelPreferences: 'Adventure',
  roles: ['ROLE_TRAVELER'],
  favoriteDestinations: [{
    id: 17,
    name: 'Ooty',
    country: 'India',
    description: 'Destination catalogue description.',
  }],
  totalTrips: 2,
  completedTrips: 1,
};

const LocationState = () => {
  const location = useLocation();
  return <div data-testid="login-route">{location.pathname} {location.state?.message}</div>;
};

const renderProfile = () => render(
  <MemoryRouter initialEntries={['/profile']}>
    <Routes>
      <Route path="/profile" element={<Profile />} />
      <Route path="/login" element={<LocationState />} />
    </Routes>
  </MemoryRouter>,
);

describe('Profile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    userService.getProfile.mockResolvedValue({ data: profile });
    userService.updateProfile.mockResolvedValue({ data: { ...profile, firstName: 'New' } });
    userService.changePassword.mockResolvedValue({});
  });

  it('loads real profile data, links favorite destinations, and syncs saved profile changes', async () => {
    renderProfile();

    expect(await screen.findByRole('heading', { name: 'Taylor Traveler' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ooty/ })).toHaveAttribute('href', '/destinations/17');

    fireEvent.change(screen.getByLabelText('First Name'), { target: { value: 'New' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Profile Changes' }));

    await waitFor(() => expect(userService.updateProfile).toHaveBeenCalledWith(expect.objectContaining({
      firstName: 'New',
      travelPreferences: 'Adventure',
    })));
    expect(authActions.updateCurrentUser).toHaveBeenCalledWith(expect.objectContaining({ firstName: 'New' }));
    expect(await screen.findByText('Profile updated successfully! ✨')).toBeInTheDocument();
  });

  it('logs out after password change because existing sessions are invalidated', async () => {
    renderProfile();
    await screen.findByRole('heading', { name: 'Taylor Traveler' });

    fireEvent.change(screen.getByLabelText('Current Password'), { target: { value: 'old-password' } });
    fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'new-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => expect(userService.changePassword).toHaveBeenCalledWith('old-password', 'new-password'));
    expect(authActions.logout).toHaveBeenCalled();
    expect(await screen.findByTestId('login-route')).toHaveTextContent('Password changed. Sign in again with your new password.');
  });
});

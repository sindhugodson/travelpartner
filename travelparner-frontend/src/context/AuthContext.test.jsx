import React from 'react';
import axios from 'axios';
import { act, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AuthProvider, useAuth } from './AuthContext';
import authService from '../services/auth.service';

vi.mock('../services/auth.service', () => ({
  default: {
    getCurrentUser: vi.fn(),
    getToken: vi.fn(),
    logout: vi.fn(),
  },
}));

const AuthStatus = () => {
  const { currentUser } = useAuth();
  return <span>{currentUser ? 'signed-in' : 'signed-out'}</span>;
};

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authService.getCurrentUser.mockReturnValue({ token: 'expired-token', username: 'traveler' });
    authService.getToken.mockReturnValue('expired-token');
  });

  it('clears a stored session after the backend rejects an expired token', async () => {
    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>
    );
    expect(await screen.findByText('signed-in')).toBeInTheDocument();

    await act(async () => {
      await axios.get('/private-resource', {
        adapter: (config) => Promise.reject({
          config,
          response: { status: 401, data: { message: 'Unauthorized' }, headers: {}, config },
        }),
      }).catch(() => {});
    });

    await waitFor(() => expect(screen.getByText('signed-out')).toBeInTheDocument());
    expect(authService.logout).toHaveBeenCalledOnce();
  });
});

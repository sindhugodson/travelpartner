import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router';
import { MemoryRouter } from 'react-router';
import Login from '../Login';
import { AuthProvider } from '../../context/AuthContext';
import { ThemeProvider } from '../../context/ThemeContext';

test('renders Login form with inputs and login button', () => {
  render(
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Login />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );

  const usernameInput = screen.getByLabelText(/username/i);
  const passwordInput = screen.getByLabelText(/password/i);
  const submitButton = screen.getByRole('button', { name: /^sign in$/i });

  expect(usernameInput).toBeInTheDocument();
  expect(passwordInput).toBeInTheDocument();
  expect(submitButton).toBeInTheDocument();
});

test('shows the sign-in notice after a profile password change', () => {
  render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[{
          pathname: '/login',
          state: {
            message: 'Password changed. Sign in again with your new password.',
            messageType: 'success',
          },
        }]}>
          <Login />
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );

  expect(screen.getByRole('status')).toHaveTextContent(
    'Password changed. Sign in again with your new password.'
  );
});

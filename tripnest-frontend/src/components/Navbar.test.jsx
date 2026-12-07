import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Navbar from './Navbar';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    currentUser: { username: 'traveler', roles: [] },
    logout: vi.fn(),
  }),
}));

vi.mock('../context/ThemeContext', () => ({
  useTheme: () => ({ isDark: false, toggleTheme: vi.fn() }),
}));

vi.mock('./NotificationBell', () => ({
  default: () => <button type="button" aria-label="Notifications">Notifications</button>,
}));

describe('Navbar responsive navigation', () => {
  beforeEach(() => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Navbar />
      </MemoryRouter>
    );
  });

  it('opens the navigation menu and closes it after selecting a route', () => {
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));

    const closeButton = screen.getByRole('button', { name: 'Close navigation menu' });
    expect(closeButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('navigation', { name: 'Primary navigation' }))
      .toContainElement(screen.getByRole('link', { name: /My Trips/ }));

    fireEvent.click(screen.getByRole('link', { name: /My Trips/ }));

    expect(screen.getByRole('button', { name: 'Open navigation menu' }))
      .toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the menu when the icon itself is clicked', () => {
    const menuButton = screen.getByRole('button', { name: 'Open navigation menu' });
    fireEvent.click(menuButton.querySelector('svg'));

    expect(screen.getByRole('button', { name: 'Close navigation menu' }))
      .toHaveAttribute('aria-expanded', 'true');
  });

  it('closes the open navigation menu with Escape', () => {
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.getByRole('button', { name: 'Open navigation menu' }))
      .toHaveAttribute('aria-expanded', 'false');
  });
});

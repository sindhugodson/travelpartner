import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NotificationBell from './NotificationBell';
import { getNotifications, markAllRead, markAsRead } from '../services/notification.service';
import { acceptInvite, getMembers } from '../services/collaboration.service';

const authUser = vi.hoisted(() => ({ id: 8, username: 'traveler' }));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ currentUser: authUser }),
}));

vi.mock('../services/notification.service', () => ({
  getNotifications: vi.fn(),
  markAllRead: vi.fn(),
  markAsRead: vi.fn(),
}));

vi.mock('../services/collaboration.service', () => ({
  getMembers: vi.fn(),
  acceptInvite: vi.fn(),
  declineInvite: vi.fn(),
}));

const notification = {
  id: 4,
  type: 'GENERAL',
  title: 'Trip reminder',
  message: 'Your trip starts soon.',
  read: false,
  createdAt: '2026-12-06T10:00:00',
};

const renderBell = () => render(
  <MemoryRouter>
    <NotificationBell />
  </MemoryRouter>,
);

describe('NotificationBell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getNotifications.mockReset().mockResolvedValue([notification]);
    markAsRead.mockResolvedValue({ ...notification, read: true });
    markAllRead.mockResolvedValue({});
  });

  it('loads authenticated notifications and persists mark-read actions', async () => {
    const secondNotification = { ...notification, id: 5, title: 'Packing reminder' };
    getNotifications.mockResolvedValue([notification, secondNotification]);
    renderBell();
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));

    expect(await screen.findByText('Trip reminder')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Mark as read' })[0]);

    await waitFor(() => expect(markAsRead).toHaveBeenCalledWith(notification.id));
    await waitFor(() => expect(screen.getByText('1')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Mark all read' }));
    await waitFor(() => expect(markAllRead).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText('1')).not.toBeInTheDocument());
  });

  it('reports load failures and retries instead of silently hiding them', async () => {
    getNotifications
      .mockRejectedValueOnce(new Error('Notifications unavailable.'))
      .mockResolvedValueOnce([]);
    renderBell();
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Notifications unavailable.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('No notifications yet')).toBeInTheDocument();
    expect(getNotifications).toHaveBeenCalledTimes(2);
  });

  it('matches invite ownership across numeric and string IDs and accepts a pending invite', async () => {
    const invite = { ...notification, type: 'GROUP_INVITE', referenceId: 99 };
    getNotifications.mockResolvedValue([invite]);
    getMembers.mockResolvedValue([{ id: 15, userId: '8', status: 'PENDING' }]);
    renderBell();
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Accept' }));

    await waitFor(() => expect(acceptInvite).toHaveBeenCalledWith(99, 15));
    expect(markAsRead).toHaveBeenCalledWith(invite.id);
  });
});

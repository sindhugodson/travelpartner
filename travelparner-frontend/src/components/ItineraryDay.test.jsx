import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ItineraryDay from './ItineraryDay';
import { addActivity, deleteActivity, reorderActivities } from '../services/trip.service';
import { generateItineraryDay } from '../services/travelGuide.service';

vi.mock('../services/trip.service', () => ({
  addActivity: vi.fn(),
  updateActivity: vi.fn(),
  deleteActivity: vi.fn(),
  reorderActivities: vi.fn(),
}));

vi.mock('../services/travelGuide.service', () => ({
  generateItineraryDay: vi.fn(),
}));

describe('ItineraryDay AI generation', () => {
  const day = { id: 12, dayNumber: 2, activities: [] };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('saves generated activities into the day and informs the parent', async () => {
    const generatedDay = {
      ...day,
      activities: [{
        id: 40,
        name: 'Visit the city museum',
        activityType: 'SIGHTSEEING',
        startTime: '09:00:00',
        endTime: '10:00:00',
        sequenceNumber: 1,
      }],
    };
    const onUpdate = vi.fn();
    generateItineraryDay.mockResolvedValue(generatedDay);

    render(<ItineraryDay day={day} tripId="8" onUpdate={onUpdate} onDelete={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Generate itinerary for Day 2 with AI' }));

    await waitFor(() => expect(screen.getByText('Visit the city museum')).toBeTruthy());
    expect(generateItineraryDay).toHaveBeenCalledWith('8', 12, {});
    expect(onUpdate).toHaveBeenCalledWith(generatedDay);
  });

  it('shows backend configuration errors without adding fabricated activities', async () => {
    generateItineraryDay.mockRejectedValue({
      response: { data: { message: 'Ollama is unavailable.' } },
    });

    render(<ItineraryDay day={day} tripId="8" onDelete={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Generate itinerary for Day 2 with AI' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Ollama is unavailable.');
    expect(screen.queryByText('Visit the city museum')).toBeNull();
  });

  it('saves an activity and publishes it to the parent itinerary', async () => {
    const activity = {
      id: 41,
      itineraryId: day.id,
      name: 'Ooty Botanical Garden',
      description: 'Explore the garden grounds.',
      activityType: 'SIGHTSEEING',
      location: 'Ooty',
      visitDurationMinutes: 90,
      latitude: 11.4127,
      longitude: 76.7031,
    };
    const onUpdate = vi.fn();
    addActivity.mockResolvedValue(activity);
    render(<ItineraryDay day={day} tripId="8" onUpdate={onUpdate} onDelete={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: '+ Activity' }));
    fireEvent.change(screen.getByLabelText('Activity Name *'), {
      target: { value: 'Ooty Botanical Garden' },
    });
    fireEvent.change(screen.getByLabelText('Location'), {
      target: { value: 'Ooty' },
    });
    fireEvent.change(screen.getByLabelText('Latitude'), {
      target: { value: '11.4127' },
    });
    fireEvent.change(screen.getByLabelText('Longitude'), {
      target: { value: '76.7031' },
    });
    fireEvent.change(screen.getByLabelText('Visit duration (minutes)'), {
      target: { value: '90' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Activity' }));

    expect(await screen.findByText('Ooty Botanical Garden')).toBeInTheDocument();
    expect(addActivity).toHaveBeenCalledWith(day.id, expect.objectContaining({
      name: 'Ooty Botanical Garden',
      latitude: 11.4127,
      longitude: 76.7031,
      visitDurationMinutes: 90,
    }));
    expect(screen.getByRole('link', { name: 'Open map for Ooty Botanical Garden' }))
      .toHaveAttribute('href', expect.stringContaining('mlat=11.4127'));
    expect(onUpdate).toHaveBeenLastCalledWith({
      ...day,
      activities: [activity],
    });
  });

  it('persists activity reordering and deletion, publishing each change to the parent', async () => {
    const garden = { id: 51, name: 'Garden', activityType: 'SIGHTSEEING', sequenceNumber: 1 };
    const lake = { id: 52, name: 'Lake', activityType: 'SIGHTSEEING', sequenceNumber: 2 };
    const reordered = [
      { ...lake, sequenceNumber: 1 },
      { ...garden, sequenceNumber: 2 },
    ];
    const onUpdate = vi.fn();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    reorderActivities.mockResolvedValue(reordered);
    deleteActivity.mockResolvedValue(undefined);
    render(
      <ItineraryDay
        day={{ ...day, activities: [garden, lake] }}
        tripId="8"
        onUpdate={onUpdate}
        onDelete={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Move Lake earlier' }));
    await waitFor(() => expect(reorderActivities).toHaveBeenCalledWith(day.id, [52, 51]));
    expect(onUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ activities: reordered }));

    fireEvent.click(document.getElementById('delete-act-51'));
    await waitFor(() => expect(deleteActivity).toHaveBeenCalledWith(day.id, 51));
    expect(screen.queryByText('Garden')).not.toBeInTheDocument();
    expect(onUpdate).toHaveBeenLastCalledWith(expect.objectContaining({
      activities: [reordered[0]],
    }));
  });
});

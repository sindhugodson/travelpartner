import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import TripTimeline from './TripTimeline';

describe('TripTimeline', () => {
  it('renders persisted activity names, descriptions, visit duration, and zero-cost values', () => {
    render(
      <TripTimeline
        itineraries={[{
          id: 2,
          dayNumber: 1,
          date: '2027-02-10',
          activities: [{
            id: 8,
            name: 'Ooty Botanical Garden',
            activityType: 'SIGHTSEEING',
            description: 'Visit the public garden.',
            location: 'Ooty',
            startTime: '09:00',
            endTime: '10:30',
            visitDurationMinutes: 90,
            cost: 0,
          }],
        }]}
      />
    );

    expect(screen.getByText('Ooty Botanical Garden')).toBeInTheDocument();
    expect(screen.getByText('Visit the public garden.')).toBeInTheDocument();
    expect(screen.getByText('90 min')).toBeInTheDocument();
    expect(screen.getByText('₹0')).toBeInTheDocument();
  });
});

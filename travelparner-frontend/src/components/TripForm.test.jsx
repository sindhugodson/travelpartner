import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import TripForm from './TripForm';
import { createTrip, getDestinations, getTripById, updateTrip } from '../services/trip.service';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  params: {},
}));

vi.mock('react-router', () => ({
  useNavigate: () => mocks.navigate,
  useParams: () => mocks.params,
}));

vi.mock('./Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));

vi.mock('../services/trip.service', () => ({
  createTrip: vi.fn(),
  getDestinations: vi.fn(),
  getTripById: vi.fn(),
  updateTrip: vi.fn(),
}));

describe('TripForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.params = {};
    getDestinations.mockResolvedValue([{ id: 3, name: 'Chennai', country: 'India' }]);
  });

  const fillRequiredFields = (startDate, endDate) => {
    fireEvent.change(screen.getByLabelText('Trip Title *'), { target: { value: 'Summer trip' } });
    fireEvent.change(screen.getByLabelText('Destination *'), { target: { value: 'Chennai, India' } });
    fireEvent.change(screen.getByLabelText('Start Date *'), { target: { value: startDate } });
    fireEvent.change(screen.getByLabelText('End Date *'), { target: { value: endDate } });
  };

  it('offers destinations from the backend and persists a valid trip', async () => {
    createTrip.mockResolvedValue({ id: 45 });
    render(<TripForm />);

    await waitFor(() => expect(getDestinations).toHaveBeenCalledOnce());
    await waitFor(() => expect(document.querySelector(
      '#trip-destination-suggestions option[value="Chennai, India"]'
    )).toBeInTheDocument());
    fillRequiredFields('2026-08-01', '2026-08-01');
    fireEvent.submit(document.getElementById('trip-form'));

    await waitFor(() => expect(createTrip).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Summer trip',
      destination: 'Chennai, India',
      startDate: '2026-08-01',
      endDate: '2026-08-01',
      numberOfTravelers: 1,
    })));
    expect(mocks.navigate).toHaveBeenCalledWith('/trips/45');
  });

  it('rejects an end date earlier than the start date before sending a request', async () => {
    render(<TripForm />);
    fillRequiredFields('2026-08-02', '2026-08-01');
    fireEvent.submit(document.getElementById('trip-form'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'End date must be on or after start date.'
    );
    expect(createTrip).not.toHaveBeenCalled();
  });

  it('loads and saves changed trip dates and budget through the update service', async () => {
    mocks.params = { id: '45' };
    getTripById.mockResolvedValue({
      id: 45,
      title: 'Summer trip',
      destination: 'Chennai, India',
      startDate: '2027-01-10',
      endDate: '2027-01-14',
      budget: 30000,
      numberOfTravelers: 2,
      status: 'PLANNED',
      description: 'Existing plan',
    });
    updateTrip.mockResolvedValue({ id: 45 });
    render(<TripForm />);

    expect(await screen.findByLabelText('Trip Title *')).toHaveValue('Summer trip');
    fireEvent.change(screen.getByLabelText('Start Date *'), {
      target: { value: '2027-01-11' },
    });
    fireEvent.change(screen.getByLabelText('End Date *'), {
      target: { value: '2027-01-15' },
    });
    fireEvent.change(screen.getByLabelText('Budget (₹)'), {
      target: { value: '50000' },
    });
    fireEvent.submit(document.getElementById('trip-form'));

    await waitFor(() => expect(updateTrip).toHaveBeenCalledWith('45', expect.objectContaining({
      startDate: '2027-01-11',
      endDate: '2027-01-15',
      budget: 50000,
    })));
    expect(mocks.navigate).toHaveBeenCalledWith('/trips/45');
  });
});

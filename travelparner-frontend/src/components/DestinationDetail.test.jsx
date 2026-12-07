import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes } from 'react-router';
import DestinationDetail from './DestinationDetail';
import { getDestinationById } from '../services/trip.service';

vi.mock('./Navbar', () => ({ default: () => <nav>TripNest navigation</nav> }));
vi.mock('./WeatherWidget', () => ({ default: () => <div>Weather information</div> }));
vi.mock('../services/trip.service', () => ({
  getDestinationById: vi.fn(),
}));

const destination = {
  id: 8,
  name: 'Munnar',
  state: 'Kerala',
  country: 'India',
  description: 'A hill station in Kerala.',
  bestTimeToVisit: 'November to February',
  popularAttractions: 'Eravikulam National Park, Mattupetty Dam',
  imageUrl: 'https://images.example.test/munnar.jpg',
  imageAttribution: 'Photographer (CC BY 4.0)',
  imageSourceUrl: 'https://commons.wikimedia.org/example',
  informationSourceUrl: 'https://www.incredibleindia.gov.in/example',
};

const renderDetail = () => render(
  <MemoryRouter initialEntries={['/destinations/8']}>
    <Routes>
      <Route path="/destinations/:id" element={<DestinationDetail />} />
    </Routes>
  </MemoryRouter>,
);

describe('DestinationDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads destination details and links attractions to Explore Places', async () => {
    getDestinationById.mockResolvedValue(destination);
    renderDetail();

    expect(await screen.findByRole('heading', { name: 'Munnar' })).toBeInTheDocument();
    expect(screen.getByText('Kerala, India')).toBeInTheDocument();
    expect(screen.getByText('November to February')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Munnar, India' }))
      .toHaveAttribute('src', destination.imageUrl);
    expect(screen.getByRole('link', { name: /Eravikulam National Park/i }))
      .toHaveAttribute('href', '/places?q=Eravikulam%20National%20Park%2C%20Munnar%2C%20Kerala%2C%20India');
    expect(screen.getByRole('link', { name: /official travel information/i }))
      .toHaveAttribute('href', destination.informationSourceUrl);
    expect(getDestinationById).toHaveBeenCalledWith('8');
  });

  it('shows a useful error when destination details cannot be loaded', async () => {
    getDestinationById.mockRejectedValue({
      response: { data: { message: 'Destination not found' } },
    });
    renderDetail();

    expect(await screen.findByRole('alert')).toHaveTextContent('Destination not found');
  });
});

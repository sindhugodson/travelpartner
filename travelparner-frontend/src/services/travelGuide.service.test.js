import axios from 'axios';
import authService from './auth.service';
import { generateItineraryDay } from './travelGuide.service';

vi.mock('axios', () => ({
  default: { post: vi.fn() },
}));

vi.mock('./auth.service', () => ({
  default: { getToken: vi.fn() },
}));

describe('generateItineraryDay', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authService.getToken.mockReturnValue('test-token');
  });

  it('posts the request to the authenticated trip itinerary generation route', async () => {
    const response = { data: { id: 12, activities: [] } };
    axios.post.mockResolvedValue(response);

    await expect(generateItineraryDay(8, 12, { preferences: 'local food' }))
      .resolves.toEqual(response.data);

    expect(axios.post).toHaveBeenCalledWith(
      '/api/trips/8/itineraries/12/generate',
      { preferences: 'local food' },
      { headers: { Authorization: 'Bearer test-token' } }
    );
  });
});

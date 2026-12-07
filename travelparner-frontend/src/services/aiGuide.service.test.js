import axios from 'axios';
import { getDestinations, getTrips } from './trip.service';
import { getExpenses } from './expense.service';
import authService from './auth.service';
import {
  createClientMessageId,
  createConversation,
  deleteConversation,
  getConversation,
  getConversations,
  getLocalTravelAssistance,
  queryAiGuide,
} from './aiGuide.service';

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('./trip.service', () => ({
  getDestinations: vi.fn(),
  getTrips: vi.fn(),
}));

vi.mock('./expense.service', () => ({
  getExpenses: vi.fn(),
}));

vi.mock('./auth.service', () => ({
  default: {
    getToken: vi.fn(),
  },
}));

describe('queryAiGuide', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getTrips.mockResolvedValue([]);
    getDestinations.mockResolvedValue([]);
    getExpenses.mockResolvedValue([]);
    authService.getToken.mockReturnValue('test-token');
    axios.get.mockResolvedValue({ data: { results: [] } });
  });

  it('sends a message with trip context to its persisted conversation', async () => {
    const trip = {
      id: 8,
      title: 'Paris visit',
      destination: 'Paris, France',
      startDate: '2026-07-01',
      endDate: '2026-07-05',
      durationDays: 5,
      numberOfTravelers: 2,
      budget: 1200,
    };
    getExpenses.mockResolvedValue([{ amount: '150.00' }]);
    axios.post.mockResolvedValue({
      data: {
        conversation: { id: 8, title: 'Paris visit' },
        userMessage: { id: 1, content: 'How much have I spent?', role: 'USER' },
        assistantMessage: { id: 2, content: 'Use the metro for local travel.', role: 'ASSISTANT' },
        suggestions: ['Packing tips'],
      },
    });

    const result = await queryAiGuide({
      conversationId: 8,
      prompt: 'How much have I spent?',
      activeTrip: trip,
      allTrips: [trip],
      travelPreferences: 'museums, local food',
      planningContext: {
        startingLocation: 'Chennai, Tamil Nadu',
        startingLatitude: 13.0800915,
        startingLongitude: 80.2807978,
        destination: 'Paris, France',
        startDate: '2027-01-10',
        endDate: '2027-01-14',
        travellerCount: '2',
        budgetInr: '90000',
        maxDistanceKm: '500',
        interests: ['culture', 'food'],
        travelType: 'CULTURE',
        accommodationPreference: 'Homestay',
        transportationPreference: 'Train',
        favouriteActivities: ['museums', 'markets'],
      },
      clientMessageId: '4e9b0f11-5fd5-49e4-ae62-b4d4bc45dc03',
    });

    expect(axios.post).toHaveBeenCalledWith(
      '/api/ai/conversations/8/messages',
      expect.objectContaining({
        content: 'How much have I spent?',
        context: expect.stringContaining('Total Spent: ₹150'),
        clientMessageId: '4e9b0f11-5fd5-49e4-ae62-b4d4bc45dc03',
      }),
      { headers: { Authorization: 'Bearer test-token' } }
    );
    expect(axios.post.mock.calls[0][1].context)
      .toContain('TRAVELER INTERESTS AND PREFERENCES:\nmuseums, local food');
    expect(axios.post.mock.calls[0][1].context).toContain(
      'CURRENT TRAVEL PLAN (user-provided):',
    );
    expect(axios.post.mock.calls[0][1].context).toContain('Total budget (INR): 90000');
    expect(axios.post.mock.calls[0][1].context).toContain('Transportation preference: Train');
    expect(result).toEqual({
      text: 'Use the metro for local travel.',
      suggestions: ['Packing tips'],
      conversation: { id: 8, title: 'Paris visit' },
      userMessage: { id: 1, content: 'How much have I spent?', role: 'USER' },
      assistantMessage: { id: 2, content: 'Use the metro for local travel.', role: 'ASSISTANT' },
    });
  });

  it('propagates backend Ollama errors instead of fabricating an answer', async () => {
    axios.post.mockRejectedValue({
      response: { status: 503, data: { message: 'Ollama is unavailable.' } },
    });

    await expect(queryAiGuide({
      conversationId: 8,
      prompt: 'Plan my trip',
      allTrips: [],
    })).rejects.toMatchObject({
      response: { status: 503, data: { message: 'Ollama is unavailable.' } },
    });

    expect(getTrips).toHaveBeenCalledOnce();
  });

  it('rejects an invalid persisted-message response', async () => {
    axios.post.mockResolvedValue({ data: { assistantMessage: { content: '  ' } } });

    await expect(queryAiGuide({
      conversationId: 8,
      prompt: 'Suggest an itinerary',
      allTrips: [],
    }))
      .rejects.toThrow('The local AI provider returned an invalid response.');
  });

  it('uses catalogue records and backend OpenStreetMap results for non-AI fallback', async () => {
    getDestinations.mockResolvedValue([
      {
        id: 4,
        name: 'Ooty',
        state: 'Tamil Nadu',
        country: 'India',
        description: 'A catalogue description.',
      },
      { id: 5, name: 'Goa', state: 'Goa', country: 'India' },
    ]);
    axios.get.mockResolvedValue({
      data: [{
        providerPlaceId: 'node:1',
        name: 'Ooty Botanical Garden',
      }],
    });

    const result = await getLocalTravelAssistance({ prompt: 'What to visit in Ooty?' });

    expect(result.destinations.map((destination) => destination.name)).toEqual(['Ooty']);
    expect(result.destinationQuery).toBe('Ooty');
    expect(result.places).toEqual([{ providerPlaceId: 'node:1', name: 'Ooty Botanical Garden' }]);
    expect(axios.get).toHaveBeenCalledWith('/api/places/search', {
      params: { q: 'Ooty' },
      headers: { Authorization: 'Bearer test-token' },
    });
  });

  it('uses the authenticated conversation endpoints for list, create, detail, and deletion', async () => {
    axios.get.mockResolvedValue({ data: [{ id: 4, title: 'Ooty' }] });
    await expect(getConversations()).resolves.toEqual([{ id: 4, title: 'Ooty' }]);
    expect(axios.get).toHaveBeenCalledWith(
      '/api/ai/conversations',
      { headers: { Authorization: 'Bearer test-token' } }
    );

    axios.post.mockResolvedValue({ data: { id: 5, title: 'New conversation' } });
    await expect(createConversation()).resolves.toEqual({ id: 5, title: 'New conversation' });
    expect(axios.post).toHaveBeenCalledWith(
      '/api/ai/conversations', {}, { headers: { Authorization: 'Bearer test-token' } }
    );

    axios.get.mockResolvedValue({ data: { id: 5, messages: [] } });
    await expect(getConversation(5)).resolves.toEqual({ id: 5, messages: [] });
    expect(axios.get).toHaveBeenCalledWith(
      '/api/ai/conversations/5',
      { headers: { Authorization: 'Bearer test-token' } }
    );

    await deleteConversation(5);
    expect(axios.delete).toHaveBeenCalledWith(
      '/api/ai/conversations/5',
      { headers: { Authorization: 'Bearer test-token' } }
    );
  });

  it('creates UUID client message identifiers accepted by the conversation API', () => {
    expect(createClientMessageId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});

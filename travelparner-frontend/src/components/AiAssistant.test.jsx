import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import AiAssistant from './AiAssistant';
import {
  createClientMessageId,
  createConversation,
  getConversation,
  getConversations,
  getLocalTravelAssistance,
  queryAiGuide,
} from '../services/aiGuide.service';
import { getTrips } from '../services/trip.service';
import userService from '../services/user.service';

const authState = vi.hoisted(() => ({ user: { id: 7, username: 'traveler' } }));
const sendMessage = async (prompt) => {
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: prompt } });
  const sendButton = screen.getByRole('button', { name: 'Send' });
  await waitFor(() => expect(sendButton).not.toBeDisabled());
  fireEvent.click(sendButton);
};

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ currentUser: authState.user }),
}));

vi.mock('../services/aiGuide.service', () => ({
  createClientMessageId: vi.fn(),
  createConversation: vi.fn(),
  getConversation: vi.fn(),
  getConversations: vi.fn(),
  getLocalTravelAssistance: vi.fn(),
  queryAiGuide: vi.fn(),
}));

vi.mock('../services/trip.service', () => ({
  getTripById: vi.fn(),
  getTrips: vi.fn(),
}));

vi.mock('../services/user.service', () => ({
  default: { getProfile: vi.fn() },
}));

describe('AiAssistant persistent conversations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.user = { id: 7, username: 'traveler' };
    getConversations.mockResolvedValue([]);
    getConversation.mockResolvedValue({ id: 1, title: 'Conversation', messages: [] });
    createClientMessageId.mockReturnValue('00000000-0000-4000-8000-000000000001');
    getTrips.mockResolvedValue([]);
    userService.getProfile.mockResolvedValue({ data: { travelPreferences: 'nature, hiking' } });
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('loads the conversation list, restores messages, and switches conversations', async () => {
    getConversations.mockResolvedValue([
      { id: 1, title: 'Ooty plan' },
      { id: 2, title: 'Tokyo plan' },
    ]);
    getConversation.mockImplementation(async (id) => ({
      id: Number(id),
      title: Number(id) === 1 ? 'Ooty plan' : 'Tokyo plan',
      messages: [{
        id: Number(id) * 10,
        role: 'USER',
        content: Number(id) === 1 ? 'Plan Ooty' : 'Plan Tokyo',
        createdAt: '2026-12-06T09:00:00',
        clientMessageId: `00000000-0000-4000-8000-${String(id).padStart(12, '0')}`,
      }],
    }));

    render(<MemoryRouter><AiAssistant /></MemoryRouter>);
    await waitFor(() => expect(getConversation).toHaveBeenCalledWith('1'));
    fireEvent.click(screen.getByRole('button', { name: /toggle ai tourist guide/i }));
    expect(await screen.findByText('Plan Ooty')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Saved conversations'), { target: { value: '2' } });
    expect(await screen.findByText('Plan Tokyo')).toBeInTheDocument();
    expect(screen.queryByText('Plan Ooty')).not.toBeInTheDocument();
  });

  it('creates a conversation and persists the user message and assistant reply', async () => {
    getConversations.mockResolvedValue([]);
    createConversation.mockResolvedValue({ id: 9, title: 'New conversation' });
    queryAiGuide.mockResolvedValue({
      conversation: { id: 9, title: 'Plan a weekend in Ooty' },
      userMessage: {
        id: 91,
        role: 'USER',
        content: 'Plan a weekend in Ooty',
        createdAt: '2026-12-06T09:00:00',
        clientMessageId: '00000000-0000-4000-8000-000000000009',
      },
      assistantMessage: {
        id: 92,
        role: 'ASSISTANT',
        content: 'Here is a practical weekend plan.',
        createdAt: '2026-12-06T09:00:01',
        clientMessageId: '00000000-0000-4000-8000-000000000009',
      },
      suggestions: ['Budget options'],
      text: 'Here is a practical weekend plan.',
    });

    render(<MemoryRouter><AiAssistant /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /toggle ai tourist guide/i }));
    await sendMessage('Plan a weekend in Ooty');

    expect(await screen.findByText('Here is a practical weekend plan.')).toBeInTheDocument();
    expect(createConversation).toHaveBeenCalledOnce();
    expect(queryAiGuide).toHaveBeenCalledWith(expect.objectContaining({
      conversationId: '9',
      prompt: 'Plan a weekend in Ooty',
    }));
    expect(screen.getByText('Plan a weekend in Ooty', { selector: 'span' })).toBeInTheDocument();
  });

  it('offers clearly labeled catalogue and place data when Ollama is unavailable', async () => {
    createConversation.mockResolvedValue({ id: 12, title: 'Ooty places' });
    queryAiGuide.mockRejectedValue({
      response: { status: 503, data: { message: 'Ollama is unavailable.' } },
    });
    getLocalTravelAssistance.mockResolvedValue({
      destinationQuery: 'Ooty',
      hasDestinationMatch: true,
      destinations: [{
        id: 4,
        name: 'Ooty',
        state: 'Tamil Nadu',
        country: 'India',
        description: 'Recorded destination description.',
        popularAttractions: 'Botanical Garden',
      }],
      places: [{
        providerPlaceId: 'node:1',
        name: 'Ooty Botanical Garden',
        category: 'garden',
        address: 'Ooty, Tamil Nadu',
      }],
      placesError: '',
    });

    render(<MemoryRouter><AiAssistant /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /toggle ai tourist guide/i }));
    await sendMessage('What should I see in Ooty?');

    expect(await screen.findByText('Local travel data — not AI-generated')).toBeInTheDocument();
    expect(screen.getByText('Ooty Botanical Garden')).toBeInTheDocument();
    expect(screen.getAllByText(/Botanical Garden/)).toHaveLength(2);
    expect(getLocalTravelAssistance).toHaveBeenCalledWith({
      prompt: 'What should I see in Ooty?',
      activeTrip: null,
    });
  });

  it('clears in-memory history on logout and loads only the next authenticated account history', async () => {
    getConversations
      .mockResolvedValueOnce([{ id: 1, title: 'Private trip' }])
      .mockResolvedValueOnce([]);
    getConversation.mockResolvedValue({
      id: 1,
      title: 'Private trip',
      messages: [{
        id: 11,
        role: 'USER',
        content: 'First account private message',
        createdAt: '2026-12-06T09:00:00',
        clientMessageId: '00000000-0000-4000-8000-000000000001',
      }],
    });
    const view = render(<MemoryRouter><AiAssistant /></MemoryRouter>);
    await waitFor(() => expect(getConversation).toHaveBeenCalledWith('1'));

    authState.user = null;
    view.rerender(<MemoryRouter><AiAssistant /></MemoryRouter>);
    expect(screen.queryByRole('button', { name: /toggle ai tourist guide/i })).not.toBeInTheDocument();

    authState.user = { id: 8, username: 'second-user' };
    view.rerender(<MemoryRouter><AiAssistant /></MemoryRouter>);
    await waitFor(() => expect(getConversations).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByRole('button', { name: /toggle ai tourist guide/i }));
    expect(screen.queryByText('First account private message')).not.toBeInTheDocument();
  });

  it('shows conversation loading failures without creating fake messages', async () => {
    getConversations.mockRejectedValue({
      response: { data: { message: 'Conversation service unavailable' } },
    });
    render(<MemoryRouter><AiAssistant /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /toggle ai tourist guide/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Conversation service unavailable');
    expect(screen.queryByText(/Trip Not Found/i)).not.toBeInTheDocument();
  });

  it('renders the embedded conversation sidebar and sends selected trip planning context', async () => {
    createConversation.mockResolvedValue({ id: 15, title: 'New conversation' });
    queryAiGuide.mockResolvedValue({
      conversation: { id: 15, title: 'Ooty weekend' },
      userMessage: {
        id: 151,
        role: 'USER',
        content: 'Make this a relaxed itinerary',
        createdAt: '2026-12-06T09:00:00',
        clientMessageId: '00000000-0000-4000-8000-000000000001',
      },
      assistantMessage: {
        id: 152,
        role: 'ASSISTANT',
        content: 'I can suggest a slower-paced itinerary.',
        createdAt: '2026-12-06T09:00:01',
        clientMessageId: '00000000-0000-4000-8000-000000000001',
      },
      suggestions: [],
    });
    const trip = {
      id: 42,
      title: 'Ooty weekend',
      destination: 'Ooty, Tamil Nadu',
      startDate: '2027-02-10',
      endDate: '2027-02-13',
      numberOfTravelers: 3,
      budget: 45000,
    };
    const plan = {
      destination: 'Ooty, Tamil Nadu',
      startDate: '2027-02-10',
      endDate: '2027-02-13',
      travellerCount: '3',
      budgetInr: '45000',
      interests: ['tea gardens', 'hiking'],
    };

    render(
      <MemoryRouter>
        <AiAssistant
          embedded
          selectedTrip={trip}
          allTripsOverride={[trip]}
          planningContext={plan}
        />
      </MemoryRouter>
    );

    expect(await screen.findByRole('navigation', { name: 'Saved conversations' })).toBeInTheDocument();
    const newChatButton = await screen.findByRole('button', { name: /new chat/i });
    await waitFor(() => expect(newChatButton).not.toBeDisabled());
    fireEvent.click(newChatButton);
    await waitFor(() => expect(createConversation).toHaveBeenCalledOnce());
    await sendMessage('Make this a relaxed itinerary');

    expect(await screen.findByText('I can suggest a slower-paced itinerary.')).toBeInTheDocument();
    expect(queryAiGuide).toHaveBeenCalledWith(expect.objectContaining({
      conversationId: '15',
      activeTrip: trip,
      allTrips: [trip],
      planningContext: plan,
    }));
  });

  it('retries a failed message with the same idempotency key', async () => {
    createConversation.mockResolvedValue({ id: 16, title: 'New conversation' });
    queryAiGuide
      .mockRejectedValueOnce({
        response: { status: 500, data: { message: 'Temporary provider error.' } },
      })
      .mockResolvedValueOnce({
        conversation: { id: 16, title: 'Weekend plan' },
        userMessage: {
          id: 161,
          role: 'USER',
          content: 'Plan an Ooty weekend',
          createdAt: '2026-12-06T09:00:00',
          clientMessageId: '00000000-0000-4000-8000-000000000001',
        },
        assistantMessage: {
          id: 162,
          role: 'ASSISTANT',
          content: 'Here is a relaxed itinerary.',
          createdAt: '2026-12-06T09:00:01',
          clientMessageId: '00000000-0000-4000-8000-000000000001',
        },
        suggestions: [],
      });

    render(<MemoryRouter><AiAssistant /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /toggle ai tourist guide/i }));
    await sendMessage('Plan an Ooty weekend');
    fireEvent.click(await screen.findByRole('button', { name: /retry response/i }));

    expect(await screen.findByText('Here is a relaxed itinerary.')).toBeInTheDocument();
    expect(queryAiGuide).toHaveBeenCalledTimes(2);
    expect(queryAiGuide.mock.calls[0][0].clientMessageId)
      .toBe(queryAiGuide.mock.calls[1][0].clientMessageId);
  });
});

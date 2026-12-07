import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation } from 'react-router';
import {
  Sparkles,
  Bot,
  Send,
  X,
  RefreshCw,
  Compass,
  CloudSun,
  DollarSign,
  Utensils,
  ListTodo,
  MessageSquare,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  createClientMessageId,
  createConversation,
  getConversation,
  getConversations,
  getLocalTravelAssistance,
  queryAiGuide,
} from '../services/aiGuide.service';
import { getTrips, getTripById } from '../services/trip.service';
import userService from '../services/user.service';
import { useAuth } from '../context/AuthContext';

const welcomeMessage = {
  id: 'welcome',
  sender: 'bot',
  text: `👋 **Hello! I'm your AI Tourist Guide & Trip Assistant.**\n\nAsk me about destinations, realistic itineraries, budgets, local food, or your trips. Conversation history is saved to your account.`,
  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  suggestions: ['🏛️ Top Places to Visit', '🍲 Famous Local Food', '💰 Budget Planning', '📋 Show My Trips']
};

const toChatMessage = (message) => ({
  id: message.id,
  sender: message.role === 'USER' ? 'user' : 'bot',
  text: message.content,
  clientMessageId: message.clientMessageId,
  time: new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
});

const conversationDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

export default function AiAssistant({
  embedded = false,
  selectedTrip = null,
  allTripsOverride,
  planningContext = null,
} = {}) {
  const location = useLocation();
  const { currentUser } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([welcomeMessage]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState('');
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [conversationError, setConversationError] = useState('');
  const [conversationErrorType, setConversationErrorType] = useState('');
  const [activeTrip, setActiveTrip] = useState(null);
  const [allTrips, setAllTrips] = useState([]);
  const [travelPreferences, setTravelPreferences] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const conversationRequestRef = useRef(0);
  const currentUserKey = currentUser?.id || currentUser?.username || '';
  const chatTrip = selectedTrip || activeTrip;
  const chatTrips = Array.isArray(allTripsOverride) ? allTripsOverride : allTrips;

  const loadConversationHistory = useCallback(async () => {
    const requestId = ++conversationRequestRef.current;
    setConversationError('');
    setConversationErrorType('');
    setLoadingConversations(true);
    try {
      const items = await getConversations();
      if (conversationRequestRef.current !== requestId) return;
      if (!Array.isArray(items)) {
        throw new Error('The conversation service returned an invalid history response.');
      }
      setConversations(items);
      if (items.length === 0) {
        setActiveConversationId('');
        setMessages([welcomeMessage]);
        return;
      }

      const firstId = String(items[0].id);
      setActiveConversationId(firstId);
      setLoadingConversation(true);
      const conversation = await getConversation(firstId);
      if (conversationRequestRef.current === requestId) {
        const loaded = (conversation.messages || []).map(toChatMessage);
        setMessages(loaded.length ? loaded : [welcomeMessage]);
      }
    } catch (error) {
      if (conversationRequestRef.current === requestId) {
        setConversationError(error.response?.data?.message
          || error.message
          || 'Could not load your saved conversations.');
        setConversationErrorType('history');
      }
    } finally {
      if (conversationRequestRef.current === requestId) {
        setLoadingConversations(false);
        setLoadingConversation(false);
      }
    }
  }, []);

  useEffect(() => {
    setConversations([]);
    setActiveConversationId('');
    setMessages([welcomeMessage]);
    setConversationError('');
    setConversationErrorType('');
    if (currentUserKey) {
      loadConversationHistory();
    } else {
      setLoadingConversations(false);
      setLoadingConversation(false);
      conversationRequestRef.current += 1;
    }
    return () => {
      conversationRequestRef.current += 1;
    };
  }, [currentUserKey, loadConversationHistory]);

  const openConversation = async (conversationId) => {
    if (loading || loadingConversation) return;
    const requestId = ++conversationRequestRef.current;
    setActiveConversationId(String(conversationId));
    setLoadingConversation(true);
    setConversationError('');
    setConversationErrorType('');
    try {
      const conversation = await getConversation(conversationId);
      if (conversationRequestRef.current === requestId) {
        const loaded = (conversation.messages || []).map(toChatMessage);
        setMessages(loaded.length ? loaded : [welcomeMessage]);
      }
    } catch (error) {
      if (conversationRequestRef.current === requestId) {
        setMessages([]);
        setConversationError(error.response?.data?.message
          || 'Could not load this conversation.');
        setConversationErrorType('conversation');
      }
    } finally {
      if (conversationRequestRef.current === requestId) {
        setLoadingConversation(false);
      }
    }
  };

  // Determine if on a specific trip detail page
  const tripMatch = location.pathname.match(/\/trips\/(\d+)/);
  const currentTripId = tripMatch ? tripMatch[1] : null;

  // Load context trips
  const loadContextData = useCallback(async () => {
    if (!currentUser) {
      setActiveTrip(null);
      setAllTrips([]);
      setTravelPreferences('');
      return;
    }
    try {
      if (currentTripId) {
        const res = await getTripById(currentTripId);
        setActiveTrip(res);
      } else {
        setActiveTrip(null);
      }
      const [tripsResult, profileResult] = await Promise.allSettled([
        getTrips(),
        userService.getProfile(),
      ]);
      if (tripsResult.status === 'fulfilled') {
        setAllTrips(tripsResult.value || []);
      } else {
        console.warn('AI Assistant trip context fetch error:', tripsResult.reason);
      }
      if (profileResult.status === 'fulfilled') {
        setTravelPreferences(profileResult.value.data?.travelPreferences || '');
      } else {
        setTravelPreferences('');
        console.warn('AI Assistant travel preferences fetch error:', profileResult.reason);
      }
    } catch (err) {
      console.warn('AI Assistant context fetch error:', err);
    }
  }, [currentTripId, currentUser]);

  useEffect(() => {
    loadContextData();
  }, [loadContextData]);

  // Update initial greeting when active trip changes
  useEffect(() => {
    if (activeTrip) {
      setMessages((prev) => {
        // If already has trip welcome, don't duplicate
        if (prev.some(m => m.tripId === activeTrip.id)) return prev;
        return [
          ...prev,
          {
            id: Date.now(),
            sender: 'bot',
            tripId: activeTrip.id,
            text: `📍 **Active Trip Context: ${activeTrip.title} (${activeTrip.destination})**\n\nI have loaded your trip details. You can ask for live weather predictions for **${activeTrip.destination}**, budget breakdown for **₹${Number(activeTrip.budget || 0).toLocaleString()}**, or top tourist spots!`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            suggestions: [
              `🌤️ Weather in ${activeTrip.destination}`,
              `🏛️ Top sights in ${activeTrip.destination}`,
              `🍲 Famous food in ${activeTrip.destination}`,
              `💰 Budget analysis`,
              `🧳 Packing checklist`
            ]
          }
        ];
      });
    }
  }, [activeTrip]);

  useEffect(() => {
    if (isOpen || embedded) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [embedded, isOpen, messages]);

  const handleNewConversation = async () => {
    if (loading || loadingConversation || loadingConversations) return;
    setConversationError('');
    setConversationErrorType('');
    setLoadingConversation(true);
    try {
      const conversation = await createConversation();
      setConversations((items) => [conversation, ...items.filter((item) => item.id !== conversation.id)]);
      setActiveConversationId(String(conversation.id));
      setMessages([welcomeMessage]);
    } catch (error) {
      setConversationError(error.response?.data?.message
        || 'Could not create a new conversation.');
      setConversationErrorType('create');
    } finally {
      setLoadingConversation(false);
    }
  };

  const handleRetryHistory = () => {
    if (conversationErrorType === 'conversation' && activeConversationId) {
      openConversation(activeConversationId);
    } else {
      loadConversationHistory();
    }
  };

  const handleSend = async (customPrompt, retryClientMessageId = null) => {
    const textToSend = (customPrompt || input).trim();
    if (!textToSend || loading || loadingConversation || loadingConversations) return;

    setConversationError('');
    setConversationErrorType('');
    let conversationId = activeConversationId;
    try {
      if (!conversationId) {
        const conversation = await createConversation();
        conversationId = String(conversation.id);
        setConversations((items) => [conversation, ...items]);
        setActiveConversationId(conversationId);
      }
    } catch (error) {
      setConversationError(error.response?.data?.message
        || 'Could not create a conversation.');
      setConversationErrorType('create');
      return;
    }

    const clientMessageId = retryClientMessageId || createClientMessageId();
    const userMsg = {
      id: `pending-${clientMessageId}`,
      sender: 'user',
      text: textToSend,
      clientMessageId,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [
      ...prev.filter((message) => message.id !== 'welcome'
        && !(message.sender === 'user' && message.clientMessageId === clientMessageId)
        && !(message.isError && message.clientMessageId === clientMessageId)),
      userMsg,
    ]);
    setInput('');
    setLoading(true);

    try {
      const response = await queryAiGuide({
        conversationId,
        prompt: textToSend,
        activeTrip: chatTrip,
        allTrips: chatTrips,
        travelPreferences,
        planningContext,
        clientMessageId,
      });

      setMessages((previous) => [
        ...previous.filter((message) => message.id !== userMsg.id
          && !(message.isError && message.clientMessageId === clientMessageId)),
        toChatMessage(response.userMessage),
        { ...toChatMessage(response.assistantMessage), suggestions: response.suggestions || [] },
      ]);
      if (response.conversation) {
        setConversations((items) => [
          response.conversation,
          ...items.filter((item) => item.id !== response.conversation.id),
        ]);
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message
        || err.message
        || 'The AI travel guide is temporarily unavailable.';
      const providerStatus = err.response?.status;
      if ([502, 503, 504].includes(providerStatus)) {
        try {
          const fallbackData = await getLocalTravelAssistance({
            prompt: textToSend,
            activeTrip: chatTrip,
          });
          setMessages((previous) => [
            ...previous,
            {
              id: Date.now() + 1,
              sender: 'bot',
              text: `${errorMessage} The information below comes from TripNest and OpenStreetMap data; it is not AI-generated.`,
              isFallback: true,
              fallbackData,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ]);
        } catch (fallbackError) {
          setMessages((previous) => [
            ...previous,
            {
              id: Date.now() + 1,
              sender: 'bot',
              text: `${errorMessage} Local destination data is also unavailable: ${fallbackError.message || 'please try again later.'}`,
              isError: true,
              retryable: !err.response?.status || err.response.status >= 500,
              retryPrompt: textToSend,
              clientMessageId,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ]);
        }
      } else {
        setMessages((previous) => [
          ...previous,
          {
            id: Date.now() + 1,
            sender: 'bot',
            text: `⚠️ ${errorMessage}`,
            isError: true,
            retryable: !providerStatus || providerStatus >= 500,
            retryPrompt: textToSend,
            clientMessageId,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  // Format markdown helper (bold, lists, code)
  const renderFormattedText = (text = '') => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      let content = line;
      // Bold replace
      const parts = content.split(/(\*\*.*?\*\*|\*.*?\*)/g);

      return (
        <div key={idx} style={{ minHeight: line.trim() ? 'auto' : '0.4rem', marginBottom: '0.2rem' }}>
          {parts.map((p, pIdx) => {
            if (p.startsWith('**') && p.endsWith('**')) {
              return <strong key={pIdx} style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{p.slice(2, -2)}</strong>;
            }
            if (p.startsWith('*') && p.endsWith('*')) {
              return <em key={pIdx} style={{ opacity: 0.85 }}>{p.slice(1, -1)}</em>;
            }
            return <span key={pIdx}>{p}</span>;
          })}
        </div>
      );
    });
  };

  if (!currentUser) return null;

  return (
    <>
      {(embedded || isOpen) && (
        <div
          id="ai-tourist-guide-widget"
          className={`ai-assistant-window${embedded ? ' ai-assistant-window--embedded' : ''}`}
          style={embedded ? undefined : {
            position: 'fixed',
            bottom: '5.25rem',
            right: '2rem',
            width: '410px',
            maxWidth: 'calc(100vw - 2.5rem)',
            height: '560px',
            maxHeight: 'calc(100vh - 7rem)',
            zIndex: 9999,
            boxShadow: 'var(--shadow-lg), 0 20px 50px rgba(0, 0, 0, 0.35)',
            borderRadius: '24px',
            overflow: 'hidden',
            animation: 'fadeUp 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
            border: '1px solid var(--border-strong)',
            background: 'var(--bg-surface)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {embedded && (
            <aside className="ai-conversation-sidebar" aria-label="Conversation history">
              <div className="ai-conversation-sidebar__header">
                <div>
                  <p className="ai-conversation-sidebar__eyebrow">CONVERSATION HISTORY</p>
                  <h2>Conversations</h2>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-auto ai-conversation-new"
                  onClick={handleNewConversation}
                  disabled={loading || loadingConversation || loadingConversations}
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>New chat</span>
                </button>
              </div>
              {loadingConversations && (
                <p className="ai-conversation-loading" role="status">Loading your saved conversations…</p>
              )}
              {conversationError && (
                <div role="alert" className="ai-conversation-error">
                  <p>{conversationError}</p>
                  {(conversationErrorType === 'history' || conversationErrorType === 'conversation') && (
                    <button
                      type="button"
                      className="btn btn-outline btn-auto"
                      onClick={handleRetryHistory}
                      disabled={loadingConversations || loadingConversation}
                    >
                      <RotateCcw size={14} aria-hidden="true" /> Retry
                    </button>
                  )}
                </div>
              )}
              <nav className="ai-conversation-list" aria-label="Saved conversations">
                {conversations.map((conversation) => {
                  const active = String(conversation.id) === activeConversationId;
                  return (
                    <button
                      key={conversation.id}
                      type="button"
                      className={`ai-conversation-item${active ? ' ai-conversation-item--active' : ''}`}
                      onClick={() => openConversation(conversation.id)}
                      disabled={loading || loadingConversation || active}
                      aria-current={active ? 'page' : undefined}
                    >
                      <MessageSquare size={16} aria-hidden="true" />
                      <span className="ai-conversation-item__title">{conversation.title}</span>
                      <time>{conversationDate(conversation.updatedAt)}</time>
                    </button>
                  );
                })}
                {!loadingConversations && conversations.length === 0 && !conversationError && (
                  <p className="ai-conversation-empty">
                    Your saved conversations will appear here. Start a new chat to begin planning.
                  </p>
                )}
              </nav>
              <div className="ai-conversation-sidebar__footer">
                <span className="ai-local-status" aria-hidden="true" />
                <span>Private to your account</span>
              </div>
            </aside>
          )}
          <section className="ai-assistant-chat-main">
          {/* AI Header */}
          <div style={{
            padding: '0.9rem 1.2rem',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(59, 130, 246, 0.15) 100%), var(--bg-card)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div style={{
                width: '36px', height: '36px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)',
                color: '#ffffff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                flexShrink: 0,
              }}>
                <Bot size={20} />
              </div>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span>AI Tourist Guide</span>
                  <span style={{ fontSize: '0.65rem', background: 'var(--accent-dim)', color: 'var(--accent)', padding: '0.1rem 0.45rem', borderRadius: '999px', fontWeight: 700, border: '1px solid var(--border-accent)' }}>
                    LOCAL AI
                  </span>
                </h4>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.1rem' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--text-tertiary)', display: 'inline-block' }} />
                  <span>{chatTrip
                    ? `Trip: ${chatTrip.destination}`
                    : planningContext?.destination
                      ? `Planning: ${planningContext.destination}`
                      : 'Ollama · backend local model'}</span>
                </div>
              </div>
            </div>

            {!embedded && <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <button
                onClick={handleNewConversation}
                className="btn btn-ghost"
                style={{ padding: '0.35rem', borderRadius: '8px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
                title="Start a New Conversation"
                aria-label="Start a new conversation"
                disabled={loading || loadingConversation || loadingConversations}
              >
                <RefreshCw size={14} />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="btn btn-ghost"
                style={{ padding: '0.35rem', borderRadius: '8px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
                title="Minimize Guide"
              >
                <X size={18} />
              </button>
            </div>}
          </div>

          {!embedded && <div style={{
            padding: '0.45rem 0.75rem',
            display: 'flex',
            gap: '0.4rem',
            borderBottom: '1px solid var(--border)',
            background: 'var(--bg-surface)',
          }}>
            <select
              aria-label="Saved conversations"
              className="form-input"
              value={activeConversationId}
              onChange={(event) => {
                if (event.target.value) openConversation(event.target.value);
              }}
              disabled={loading || loadingConversations || loadingConversation}
              style={{ minWidth: 0, flex: 1, padding: '0.35rem 0.55rem', fontSize: '0.75rem' }}
            >
              <option value="">
                {loadingConversations ? 'Loading conversations…' : 'New conversation'}
              </option>
              {conversations.map((conversation) => (
                <option key={conversation.id} value={String(conversation.id)}>
                  {conversation.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleNewConversation}
              disabled={loading || loadingConversation || loadingConversations}
              className="btn btn-secondary"
              style={{ padding: '0.35rem 0.6rem', fontSize: '0.72rem', whiteSpace: 'nowrap' }}
            >
              New
            </button>
          </div>}
          {conversationError && !embedded && (
            <div role="alert" className="alert alert-error" style={{ margin: '0.4rem 0.75rem', padding: '0.45rem 0.6rem', fontSize: '0.75rem' }}>
              {conversationError}
              {(conversationErrorType === 'history' || conversationErrorType === 'conversation') && (
                <button type="button" className="btn btn-outline btn-auto" onClick={handleRetryHistory}>
                  <RotateCcw size={14} aria-hidden="true" /> Retry
                </button>
              )}
            </div>
          )}

          {/* Quick Context Action Bar */}
          <div style={{
            padding: '0.4rem 0.75rem',
            background: 'var(--bg-elevated)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            gap: '0.35rem',
            overflowX: 'auto',
            whiteSpace: 'nowrap',
          }}>
            <button
              onClick={() => handleSend(`Weather and packing advice for ${chatTrip?.destination || planningContext?.destination || 'my destination'}`)}
              style={{ padding: '0.25rem 0.55rem', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-surface)', fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer' }}
            >
              <CloudSun size={12} style={{ color: '#0284c7' }} /> Weather
            </button>
            <button
              onClick={() => handleSend(`Top sights and places to visit in ${chatTrip?.destination || planningContext?.destination || 'my destination'}`)}
              style={{ padding: '0.25rem 0.55rem', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-surface)', fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer' }}
            >
              <Compass size={12} style={{ color: '#10b981' }} /> Sights
            </button>
            <button
              onClick={() => handleSend(`Famous food and dining in ${chatTrip?.destination || planningContext?.destination || 'my destination'}`)}
              style={{ padding: '0.25rem 0.55rem', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-surface)', fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer' }}
            >
              <Utensils size={12} style={{ color: '#f59e0b' }} /> Food
            </button>
            <button
              onClick={() => handleSend(chatTrip || planningContext?.budgetInr ? 'Analyze my trip budget' : 'Trip budget tips')}
              style={{ padding: '0.25rem 0.55rem', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-surface)', fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer' }}
            >
              <DollarSign size={12} style={{ color: '#10b981' }} /> Budget
            </button>
            <button
              onClick={() => handleSend('Show my trips')}
              style={{ padding: '0.25rem 0.55rem', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-surface)', fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer' }}
            >
              <ListTodo size={12} style={{ color: '#8b5cf6' }} /> My Trips
            </button>
          </div>

          {/* Messages Container */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
            background: 'var(--bg-base)',
          }}>
            {loadingConversation && (
              <div role="status" style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                Loading conversation…
              </div>
            )}
            {messages.map((m) => {
              const isUser = m.sender === 'user';
              return (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignSelf: isUser ? 'flex-end' : 'flex-start',
                    maxWidth: isUser ? '85%' : '92%',
                  }}
                >
                  <div style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.45rem',
                    flexDirection: isUser ? 'row-reverse' : 'row'
                  }}>
                    {!isUser && (
                      <div style={{
                        width: '26px', height: '26px',
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #10b981, #3b82f6)',
                        color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0,
                        fontSize: '0.7rem',
                        marginTop: '0.2rem'
                      }}>
                        {m.isFallback ? '📚' : '🤖'}
                      </div>
                    )}

                    <div style={{
                      padding: '0.75rem 0.95rem',
                      borderRadius: '16px',
                      borderBottomRightRadius: isUser ? '4px' : '16px',
                      borderBottomLeftRadius: isUser ? '16px' : '4px',
                      background: isUser
                        ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
                        : 'var(--bg-elevated)',
                      color: isUser ? '#ffffff' : 'var(--text-primary)',
                      border: isUser ? 'none' : '1px solid var(--border)',
                      boxShadow: isUser ? '0 3px 10px rgba(16, 185, 129, 0.25)' : '0 2px 6px rgba(0, 0, 0, 0.05)',
                      fontSize: '0.84rem',
                      lineHeight: 1.55,
                      wordBreak: 'break-word',
                    }}>
                      <div role={m.isError ? 'alert' : m.isFallback ? 'status' : undefined}>
                        {m.isFallback ? (
                          <div>
                            <strong>Local travel data — not AI-generated</strong>
                            <p style={{ margin: '0.4rem 0 0.6rem' }}>{m.text}</p>
                            {!m.fallbackData.hasDestinationMatch
                              && !chatTrip
                              && <p>No matching catalogue destination was found; these are available TripNest catalogue records.</p>}
                            {m.fallbackData.destinations.map((destination) => (
                              <div
                                key={destination.id || destination.name}
                                style={{
                                  marginTop: '0.5rem',
                                  padding: '0.55rem',
                                  border: '1px solid var(--border)',
                                  borderRadius: '10px',
                                }}
                              >
                                <strong>{destination.name}</strong>
                                <div style={{ color: 'var(--text-secondary)' }}>
                                  {[destination.state, destination.country].filter(Boolean).join(', ')}
                                </div>
                                {destination.description && <p style={{ margin: '0.3rem 0' }}>{destination.description}</p>}
                                {destination.bestTimeToVisit && (
                                  <div>Best time listed: {destination.bestTimeToVisit}</div>
                                )}
                                {destination.popularAttractions && (
                                  <div>Catalogue attractions: {destination.popularAttractions}</div>
                                )}
                                {destination.id && (
                                  <Link to={`/destinations/${destination.id}`}>Destination details</Link>
                                )}
                              </div>
                            ))}
                            {m.fallbackData.destinationQuery && (
                              <div style={{ marginTop: '0.65rem' }}>
                                <strong>OpenStreetMap places near {m.fallbackData.destinationQuery}</strong>
                                {m.fallbackData.places.length > 0 ? (
                                  <ul style={{ paddingLeft: '1.2rem', margin: '0.3rem 0' }}>
                                    {m.fallbackData.places.map((place) => (
                                      <li key={place.providerPlaceId || `${place.name}-${place.address}`}>
                                        <strong>{place.name}</strong>
                                        {place.category ? ` · ${place.category}` : ''}
                                        {place.address ? ` — ${place.address}` : ''}
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  !m.fallbackData.placesError
                                    && <p>No OpenStreetMap places were returned for this search.</p>
                                )}
                                {m.fallbackData.placesError && (
                                  <p role="alert">{m.fallbackData.placesError}</p>
                                )}
                                <a
                                  href="https://www.openstreetmap.org/copyright"
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ fontSize: '0.72rem' }}
                                >
                                  © OpenStreetMap contributors
                                </a>
                              </div>
                            )}
                            {!m.fallbackData.destinationQuery && (
                              <p>Include a destination name to look up its available places.</p>
                            )}
                          </div>
                        ) : renderFormattedText(m.text)}
                      </div>
                      {!isUser && !m.isError && !m.isFallback && m.id !== 'welcome' && (
                        <p className="ai-message-disclaimer">
                          Suggestions may be unverified. Confirm current prices and opening hours with official sources.
                        </p>
                      )}
                      {m.isError && m.retryable && m.retryPrompt && (
                        <button
                          type="button"
                          className="btn btn-outline btn-auto ai-message-retry"
                          onClick={() => handleSend(m.retryPrompt, m.clientMessageId)}
                          disabled={loading}
                        >
                          <RotateCcw size={14} aria-hidden="true" /> Retry response
                        </button>
                      )}

                      <div style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        fontSize: '0.62rem',
                        marginTop: '0.35rem',
                        opacity: isUser ? 0.8 : 0.6
                      }}>
                        {m.time}
                      </div>
                    </div>
                  </div>

                  {/* Suggestion Chips */}
                  {m.suggestions && m.suggestions.length > 0 && (
                    <div style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '0.3rem',
                      marginTop: '0.45rem',
                      paddingLeft: isUser ? 0 : '2rem'
                    }}>
                      {m.suggestions.map((sug, sIdx) => (
                        <button
                          key={sIdx}
                          onClick={() => handleSend(sug)}
                          style={{
                            padding: '0.2rem 0.6rem',
                            fontSize: '0.7rem',
                            borderRadius: '9999px',
                            border: '1px solid var(--border-accent)',
                            background: 'var(--accent-dim)',
                            color: 'var(--accent)',
                            cursor: 'pointer',
                            transition: 'all 0.15s',
                            fontWeight: 600
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.04)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', alignSelf: 'flex-start' }}>
                <div style={{
                  width: '26px', height: '26px', borderRadius: '8px',
                  background: 'linear-gradient(135deg, #10b981, #3b82f6)',
                  color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem'
                }}>
                  🤖
                </div>
                <div style={{
                  padding: '0.6rem 0.9rem',
                  borderRadius: '16px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-secondary)',
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}>
                  <Sparkles size={14} className="animate-spin" style={{ color: 'var(--accent)' }} />
                  <span>Tourist Guide is thinking...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            style={{
              padding: '0.7rem 0.9rem',
              background: 'var(--bg-surface)',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about weather, places, food, budget..."
              className="form-input"
              aria-label="Message"
              maxLength={2000}
              disabled={loading || loadingConversation || loadingConversations}
              style={{
                flex: 1,
                padding: '0.6rem 0.9rem',
                fontSize: '0.84rem',
                borderRadius: '9999px',
                border: '1px solid var(--border-strong)',
                background: 'var(--bg-base)',
              }}
            />
            <button
              type="submit"
              disabled={loading || loadingConversation || loadingConversations || !input.trim()}
              className="btn btn-primary btn-auto"
              style={{
                borderRadius: '9999px',
                padding: '0.6rem 1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.8rem',
                fontWeight: 700,
                flexShrink: 0,
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
              }}
            >
              <Send size={14} />
              <span>Send</span>
            </button>
          </form>
          <p className="ai-chat-disclaimer">
            AI responses are suggestions. Verify current prices, opening hours, and availability with official sources.
          </p>
          </section>
        </div>
      )}

      {!embedded && <button
        onClick={() => setIsOpen(!isOpen)}
        id="floating-ai-guide-agent-btn"
        style={{
          position: 'fixed',
          bottom: '1.75rem',
          right: '2rem',
          height: '48px',
          padding: isOpen ? '0 1rem' : '0 1.25rem',
          borderRadius: '9999px',
          background: isOpen
            ? 'var(--bg-elevated)'
            : 'linear-gradient(135deg, #10b981 0%, #2563eb 100%)',
          color: '#ffffff',
          border: '1px solid rgba(255, 255, 255, 0.25)',
          boxShadow: '0 8px 24px rgba(16, 185, 129, 0.4)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontWeight: 700,
          fontSize: '0.875rem',
          cursor: 'pointer',
          zIndex: 9998,
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0) scale(1)'; }}
        title={isOpen ? 'Close AI Tourist Guide' : 'Open AI Tourist Guide & Trip Assistant'}
        aria-label="Toggle AI Tourist Guide"
      >
        {isOpen ? (
          <>
            <X size={17} />
            <span>Close Guide</span>
          </>
        ) : (
          <>
            <Sparkles size={17} />
            <span>AI Guide</span>
          </>
        )}
      </button>}
    </>
  );
}

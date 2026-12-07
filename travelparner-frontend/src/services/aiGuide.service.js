import axios from 'axios';
import { getDestinations, getTrips } from './trip.service';
import { getExpenses } from './expense.service';
import { searchPlaces } from './travelGuide.service';
import authService from './auth.service';


/**
 * Fetch dynamic Open-Meteo weather forecast for any destination
 */
export async function getLiveWeatherForecast(destinationName) {
  if (!destinationName) return null;
  const cleanName = destinationName.split(',')[0].trim();
  try {
    const geoRes = await axios.get(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanName)}&count=5&language=en&format=json`
    );
    if (!geoRes.data?.results || geoRes.data.results.length === 0) return null;

    const results = geoRes.data.results;
    const searchLower = cleanName.toLowerCase();
    // Pick best match: exact name match first, then startsWith, then first result
    const best = results.find(r => r.name.toLowerCase() === searchLower)
      || results.find(r => r.name.toLowerCase().startsWith(searchLower))
      || results[0];

    const { latitude, longitude, name, country } = best;

    const weatherRes = await axios.get(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`
    );

    return {
      cityName: `${name}${country ? ', ' + country : ''}`,
      current: weatherRes.data.current,
      daily: weatherRes.data.daily,
    };
  } catch (err) {
    console.warn('Weather fetch error in AI Guide:', err);
    return null;
  }
}

/**
 * Interpret Weather Code into human-readable description and icon
 */
export function interpretWeatherCode(code) {
  if (code === 0) return { text: 'Clear Sky ☀️', icon: '☀️', advice: 'Sunny and bright! Wear sunscreen and light clothes.' };
  if (code <= 3) return { text: 'Partly Cloudy ⛅', icon: '⛅', advice: 'Comfortable weather for sightseeing and outdoor tours.' };
  if (code <= 48) return { text: 'Foggy 🌫️', icon: '🌫️', advice: 'Reduced visibility in mornings. Carry a light jacket.' };
  if (code <= 67) return { text: 'Rain Showers 🌧️', icon: '🌧️', advice: 'Carry an umbrella or rain poncho. Great time for indoor museums.' };
  if (code <= 77) return { text: 'Snowy ❄️', icon: '❄️', advice: 'Dress in thermal layers and wear non-slip boots.' };
  if (code <= 99) return { text: 'Thunderstorm ⛈️', icon: '⛈️', advice: 'Keep an umbrella and watch for local alerts.' };
  return { text: 'Fair 🌤️', icon: '🌤️', advice: 'Pleasant travel conditions.' };
}

const getAuthHeader = () => {
  const token = authService.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const getConversations = () =>
  axios.get('/api/ai/conversations', { headers: getAuthHeader() }).then((response) => response.data);

export const createConversation = () =>
  axios.post('/api/ai/conversations', {}, { headers: getAuthHeader() })
    .then((response) => response.data);

export const getConversation = (conversationId) =>
  axios.get(`/api/ai/conversations/${conversationId}`, { headers: getAuthHeader() })
    .then((response) => response.data);

export const deleteConversation = (conversationId) =>
  axios.delete(`/api/ai/conversations/${conversationId}`, { headers: getAuthHeader() });

export function createClientMessageId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.random() * 16 | 0;
    return (character === 'x' ? random : (random & 0x3 | 0x8)).toString(16);
  });
}

/**
 * Persist a message through the authenticated conversation API; the backend calls Ollama.
 */
async function sendConversationMessage({ conversationId, prompt, context, clientMessageId }) {
  if (!conversationId) {
    throw new Error('Create or select a conversation before sending a message.');
  }
  const response = await axios.post(
    `/api/ai/conversations/${conversationId}/messages`,
    {
      content: prompt,
      context,
      clientMessageId: clientMessageId || createClientMessageId(),
    },
    { headers: getAuthHeader() }
  );
  const data = response.data;
  if (!data?.assistantMessage || typeof data.assistantMessage.content !== 'string'
      || !data.assistantMessage.content.trim()
      || !data.userMessage || typeof data.userMessage.content !== 'string') {
    throw new Error('The local AI provider returned an invalid response.');
  }
  return {
    text: data.assistantMessage.content,
    suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
    conversation: data.conversation,
    userMessage: data.userMessage,
    assistantMessage: data.assistantMessage,
  };
}

const normalize = (value) => (value || '').trim().toLowerCase();

/**
 * Load factual catalogue and OpenStreetMap place data when local AI is unavailable.
 * This is a data lookup only and must not be presented as an AI-generated answer.
 */
export async function getLocalTravelAssistance({ prompt, activeTrip = null }) {
  const destinations = await getDestinations();
  if (!Array.isArray(destinations)) {
    throw new Error('TripNest destination data could not be loaded.');
  }

  const searchText = normalize(activeTrip?.destination || prompt);
  const matchingDestinations = destinations.filter((destination) =>
    [destination.name, destination.state, destination.country]
      .some((value) => {
        const normalizedValue = normalize(value);
        return normalizedValue.length > 2 && searchText.includes(normalizedValue);
      }));
  matchingDestinations.sort((left, right) => {
    const nameMatch = (destination) => searchText.includes(normalize(destination.name)) ? 0 : 1;
    return nameMatch(left) - nameMatch(right);
  });
  const selectedDestination = matchingDestinations.find((destination) =>
    normalize(searchText).includes(normalize(destination.name)))
    || matchingDestinations[0];
  const destinationQuery = activeTrip?.destination
    || selectedDestination?.name
    || null;

  let places = [];
  let placesError = '';
  if (destinationQuery) {
    try {
      const results = await searchPlaces({ q: destinationQuery });
      places = Array.isArray(results) ? results.slice(0, 8) : [];
    } catch (error) {
      placesError = error.response?.data?.message
        || 'OpenStreetMap place data could not be loaded.';
    }
  }

  return {
    destinationQuery,
    destinations: matchingDestinations.length
      ? matchingDestinations.slice(0, 5)
      : (activeTrip ? [] : destinations.slice(0, 5)),
    places,
    placesError,
    hasDestinationMatch: matchingDestinations.length > 0,
  };
}

/**
 * Send a message with current trip and optional live-weather context to the persisted conversation.
 */
export async function queryAiGuide({
  conversationId,
  prompt,
  activeTrip = null,
  allTrips = [],
  travelPreferences = '',
  planningContext = null,
  clientMessageId,
}) {
  const query = (prompt || '').trim();
  if (!query) {
    throw new Error('Enter a question for the AI travel guide.');
  }

  // 1. Gather all live context: Trips, Expenses, and Weather
  let tripsList = allTrips;
  if (!tripsList || tripsList.length === 0) {
    tripsList = await getTrips();
  }
  if (!Array.isArray(tripsList)) {
    throw new Error('Trip data could not be loaded for the AI travel guide.');
  }

  let expenses = [];
  if (activeTrip?.id) {
    expenses = await getExpenses(activeTrip.id);
    if (!Array.isArray(expenses)) {
      throw new Error('Expense data could not be loaded for the AI travel guide.');
    }
  }

  const targetDestination = activeTrip?.destination
    || planningContext?.destination
    || query.match(/in ([a-zA-Z\s]+)/)?.[1]?.trim();
  const weatherData = targetDestination ? await getLiveWeatherForecast(targetDestination) : null;

  // 2. Build live context block for the LLM
  let contextBlock = `--- LIVE TRAVELPARTNER CONTEXT ---\n`;
  if (activeTrip) {
    const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const budgetNum = Number(activeTrip.budget || 0);
    const remaining = budgetNum > 0 ? (budgetNum - totalSpent) : 0;

    contextBlock += `ACTIVE TRIP:\n`;
    contextBlock += `• Title: ${activeTrip.title}\n`;
    contextBlock += `• Destination: ${activeTrip.destination}\n`;
    contextBlock += `• Dates: ${activeTrip.startDate} to ${activeTrip.endDate} (${activeTrip.durationDays} days)\n`;
    contextBlock += `• Travelers: ${activeTrip.numberOfTravelers}\n`;
    contextBlock += `• Total Budget: ₹${budgetNum.toLocaleString()}\n`;
    contextBlock += `• Total Spent: ₹${totalSpent.toLocaleString()} (${expenses.length} logged expenses)\n`;
    contextBlock += `• Remaining Budget: ₹${remaining.toLocaleString()}\n\n`;
    if (activeTrip.description?.trim()) {
      contextBlock += `• Trip notes and interests: ${activeTrip.description.trim()}\n\n`;
    }
  }

  if (travelPreferences.trim()) {
    contextBlock += `TRAVELER INTERESTS AND PREFERENCES:\n${travelPreferences.trim()}\n\n`;
  }

  if (planningContext) {
    const selectedCoordinates = planningContext.startingLatitude != null
      && planningContext.startingLongitude != null
      ? `${planningContext.startingLatitude}, ${planningContext.startingLongitude}`
      : '';
    const planningDetails = [
      ['Starting location', planningContext.startingLocation],
      ['Selected starting coordinates', selectedCoordinates],
      ['Destination', planningContext.destination],
      ['Travel dates', planningContext.startDate && planningContext.endDate
        ? `${planningContext.startDate} to ${planningContext.endDate}`
        : ''],
      ['Number of travellers', planningContext.travellerCount],
      ['Total budget (INR)', planningContext.budgetInr],
      ['Maximum distance (km)', planningContext.maxDistanceKm],
      ['Travel interests', Array.isArray(planningContext.interests)
        ? planningContext.interests.join(', ')
        : planningContext.interests],
      ['Travel type', planningContext.travelType],
      ['Accommodation preference', planningContext.accommodationPreference],
      ['Transportation preference', planningContext.transportationPreference],
      ['Favourite activities', Array.isArray(planningContext.favouriteActivities)
        ? planningContext.favouriteActivities.join(', ')
        : planningContext.favouriteActivities],
    ].filter(([, value]) => value != null && String(value).trim() !== '');

    if (planningDetails.length > 0) {
      contextBlock += 'CURRENT TRAVEL PLAN (user-provided):\n';
      planningDetails.forEach(([label, value]) => {
        contextBlock += `• ${label}: ${value}\n`;
      });
      contextBlock += '\n';
    }
  }

  if (tripsList && tripsList.length > 0) {
    contextBlock += `ALL USER TRIPS IN MY TRIPS:\n`;
    tripsList.forEach((t, i) => {
      contextBlock += `${i + 1}. "${t.title}" -> Destination: ${t.destination}, Dates: ${t.startDate} to ${t.endDate}, Budget: ₹${Number(t.budget || 0).toLocaleString()}, Status: ${t.status}\n`;
    });
    contextBlock += `\n`;
  }

  if (weatherData && weatherData.current) {
    const cur = weatherData.current;
    const interp = interpretWeatherCode(cur.weather_code);
    contextBlock += `REAL-TIME WEATHER FORECAST FOR ${weatherData.cityName.toUpperCase()}:\n`;
    contextBlock += `• Current Temperature: ${cur.temperature_2m}°C\n`;
    contextBlock += `• Condition: ${interp.text}\n`;
    contextBlock += `• Relative Humidity: ${cur.relative_humidity_2m}%\n`;
    contextBlock += `• Wind Speed: ${cur.wind_speed_10m} km/h\n`;
    if (weatherData.daily?.time) {
      contextBlock += `• 4-Day Forecast: ` + weatherData.daily.time.slice(0, 4).map((d, i) => {
        const code = weatherData.daily.weather_code[i];
        const max = weatherData.daily.temperature_2m_max[i];
        const min = weatherData.daily.temperature_2m_min[i];
        const pop = weatherData.daily.precipitation_probability_max?.[i] || 0;
        return `${d}: ${min}°C-${max}°C (${interpretWeatherCode(code).text}, Rain: ${pop}%)`;
      }).join(' | ') + `\n`;
    }
  }
  contextBlock += `--- END CONTEXT ---\n`;

  return sendConversationMessage({
    conversationId, prompt: query, context: contextBlock, clientMessageId,
  });
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, Heart, MapPin, Sparkles } from 'lucide-react';
import Navbar from './Navbar';
import AiAssistant from './AiAssistant';
import { getRecommendations, searchPlaces } from '../services/travelGuide.service';
import { createTrip, getTrips } from '../services/trip.service';
import userService from '../services/user.service';

const initialForm = {
  startingLocation: '',
  startingLatitude: null,
  startingLongitude: null,
  destination: '',
  startDate: '',
  endDate: '',
  travellerCount: '1',
  budgetInr: '',
  interests: '',
  travelType: '',
  maxDistanceKm: '',
  accommodationPreference: '',
  transportationPreference: '',
  favouriteActivities: '',
};

const splitList = (value) => value.split(',').map((item) => item.trim()).filter(Boolean);

const TravelGuide = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [trips, setTrips] = useState([]);
  const [tripsLoading, setTripsLoading] = useState(true);
  const [tripLoadError, setTripLoadError] = useState('');
  const [selectedTripId, setSelectedTripId] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [aiSummary, setAiSummary] = useState('');
  const [dataNotes, setDataNotes] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locationSearchLoading, setLocationSearchLoading] = useState(false);
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [selectedStartingLocation, setSelectedStartingLocation] = useState(null);
  const [locationSearchError, setLocationSearchError] = useState('');
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [busyRecommendation, setBusyRecommendation] = useState(null);
  const locationSearchRequestId = useRef(0);

  useEffect(() => {
    let active = true;
    getTrips()
      .then((result) => {
        if (!Array.isArray(result)) {
          throw new Error('Trip service returned an invalid trip list.');
        }
        if (active) setTrips(result);
      })
      .catch(() => {
        if (active) setTripLoadError('Existing trips could not be loaded. You can still create a new plan.');
      })
      .finally(() => {
        if (active) setTripsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedTrip = trips.find((trip) => String(trip.id) === selectedTripId) || null;
  const planningContext = useMemo(() => ({
    startingLocation: form.startingLocation.trim(),
    startingLatitude: form.startingLatitude,
    startingLongitude: form.startingLongitude,
    destination: form.destination.trim(),
    startDate: form.startDate,
    endDate: form.endDate,
    travellerCount: form.travellerCount,
    budgetInr: form.budgetInr,
    maxDistanceKm: form.maxDistanceKm,
    interests: splitList(form.interests),
    travelType: form.travelType,
    accommodationPreference: form.accommodationPreference.trim(),
    transportationPreference: form.transportationPreference.trim(),
    favouriteActivities: splitList(form.favouriteActivities),
  }), [form]);

  const selectTripContext = (event) => {
    const tripId = event.target.value;
    setSelectedTripId(tripId);
    const trip = trips.find((item) => String(item.id) === tripId);
    if (!trip) return;
    setForm((current) => ({
      ...current,
      destination: trip.destination || current.destination,
      startDate: trip.startDate || current.startDate,
      endDate: trip.endDate || current.endDate,
      travellerCount: trip.numberOfTravelers == null
        ? current.travellerCount
        : String(trip.numberOfTravelers),
      budgetInr: trip.budget == null ? current.budgetInr : String(trip.budget),
    }));
  };

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'startingLocation' ? { startingLatitude: null, startingLongitude: null } : {}),
    }));
    if (name === 'startingLocation') {
      locationSearchRequestId.current += 1;
      setLocationSearchLoading(false);
      setSelectedStartingLocation(null);
      setLocationSuggestions([]);
      setLocationSearchError('');
    }
  };

  const handleLocationSearch = async () => {
    const query = form.startingLocation.trim();
    if (query.length < 2) {
      setLocationSearchError('Enter at least two characters to search for a location.');
      setLocationSuggestions([]);
      return;
    }

    const requestId = ++locationSearchRequestId.current;
    setLocationSearchLoading(true);
    setLocationSearchError('');
    setLocationSuggestions([]);
    try {
      const results = await searchPlaces({ q: query });
      if (requestId !== locationSearchRequestId.current) return;
      const validResults = Array.isArray(results)
        ? results.filter((place) => place.latitude != null && place.longitude != null
          && Number.isFinite(Number(place.latitude))
          && Number.isFinite(Number(place.longitude)))
        : [];
      setLocationSuggestions(validResults);
      if (validResults.length === 0) {
        setLocationSearchError('No matching locations found. Try adding a nearby town, region, or country.');
      }
    } catch (requestError) {
      if (requestId === locationSearchRequestId.current) {
        setLocationSearchError(requestError.response?.data?.message
          || 'Location search is temporarily unavailable. Please try again.');
      }
    } finally {
      if (requestId === locationSearchRequestId.current) {
        setLocationSearchLoading(false);
      }
    }
  };

  const selectStartingLocation = (place) => {
    if (place.latitude == null || place.longitude == null) {
      setLocationSearchError('This location result does not contain valid coordinates. Choose another result.');
      return;
    }
    const latitude = Number(place.latitude);
    const longitude = Number(place.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
        || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      setLocationSearchError('This location result does not contain valid coordinates. Choose another result.');
      return;
    }

    locationSearchRequestId.current += 1;
    setLocationSearchLoading(false);
    setForm((current) => ({
      ...current,
      startingLatitude: latitude,
      startingLongitude: longitude,
    }));
    setSelectedStartingLocation(place);
    setLocationSuggestions([]);
    setLocationSearchError('');
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    setError('');
    setActionMessage('');
    setAiSummary('');
    setDataNotes([]);
    if (form.endDate < form.startDate) {
      setError('Travel end date must be on or after the start date.');
      return;
    }
    const distanceText = form.maxDistanceKm.trim();
    const maxDistanceKm = distanceText ? Number(distanceText) : null;
    if (maxDistanceKm !== null
        && (!Number.isInteger(maxDistanceKm) || maxDistanceKm < 1 || maxDistanceKm > 20000)) {
      setError('Maximum distance must be a whole number between 1 and 20000 km.');
      return;
    }
    if (maxDistanceKm !== null
        && (form.startingLatitude == null || form.startingLongitude == null)) {
      setError('Search for and select a starting location before applying a maximum-distance filter.');
      return;
    }

    setLoading(true);
    try {
      const result = await getRecommendations({
        startingLocation: form.startingLocation.trim(),
        startingLatitude: form.startingLatitude,
        startingLongitude: form.startingLongitude,
        destination: form.destination.trim(),
        destinationDiscovery: !form.destination.trim(),
        startDate: form.startDate,
        endDate: form.endDate,
        travellerCount: Number(form.travellerCount),
        budgetInr: form.budgetInr ? Number(form.budgetInr) : null,
        interests: splitList(form.interests),
        travelType: form.travelType || null,
        maxDistanceKm: form.maxDistanceKm ? Number(form.maxDistanceKm) : null,
        accommodationPreference: form.accommodationPreference.trim(),
        transportationPreference: form.transportationPreference.trim(),
        favouriteActivities: splitList(form.favouriteActivities),
      });
      setRecommendations(Array.isArray(result?.recommendations) ? result.recommendations : []);
      setAiSummary(typeof result?.aiSummary === 'string' ? result.aiSummary : '');
      setDataNotes(Array.isArray(result?.dataNotes) ? result.dataNotes : []);
      setHasSearched(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message
        || 'Could not load recommendations. Check your connection and try again.');
      setRecommendations([]);
      setAiSummary('');
      setDataNotes([]);
      setHasSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToTrip = async (recommendation) => {
    if (!form.startDate || !form.endDate) {
      setError('Choose travel dates before adding a destination to a trip.');
      return;
    }
    const key = recommendation.id || recommendation.providerPlaceId || recommendation.name;
    setBusyRecommendation(key);
    setError('');
    try {
      const trip = await createTrip({
        title: `Trip to ${recommendation.name}`,
        destination: [recommendation.name, recommendation.country].filter(Boolean).join(', '),
        startDate: form.startDate,
        endDate: form.endDate,
        budget: form.budgetInr ? Number(form.budgetInr) : null,
        numberOfTravelers: Number(form.travellerCount),
      });
      setActionMessage(`${recommendation.name} was added to My Trips.`);
      navigate(`/trips/${trip.id}`);
    } catch {
      setError('Could not add this destination to your trips.');
    } finally {
      setBusyRecommendation(null);
    }
  };

  const handleSaveFavorite = async (recommendation) => {
    if (!recommendation.id) {
      setError('This place cannot be saved as a destination favourite.');
      return;
    }
    const key = recommendation.id;
    setBusyRecommendation(key);
    setError('');
    try {
      await userService.toggleFavorite(key);
      setActionMessage(`${recommendation.name} was saved to your destination favourites.`);
    } catch {
      setError('Could not save this destination to favourites.');
    } finally {
      setBusyRecommendation(null);
    }
  };

  return (
    <div className="page-root">
      <Navbar />
      <main className="page-content ai-guide-page">
        <header className="page-header ai-guide-header">
          <div>
            <h1 className="page-title">AI Travel Guide</h1>
            <p className="page-subtitle">
              Plan with your trip details, keep every conversation, and refine your itinerary with local AI.
            </p>
          </div>
        </header>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {actionMessage && <div className="alert alert-success" role="status">{actionMessage}</div>}

        <div className="ai-guide-workspace">
          <AiAssistant
            embedded
            selectedTrip={selectedTrip}
            allTripsOverride={trips}
            planningContext={planningContext}
          />

          <aside className="ai-guide-planner" aria-label="Trip planning details">
            <section className="section-card ai-guide-planner-card" aria-labelledby="guide-form-title">
              <div className="ai-guide-planner-heading">
                <div className="ai-guide-planner-heading__icon">
                  <Sparkles size={19} aria-hidden="true" />
                </div>
                <div>
                  <h2 id="guide-form-title">Trip details</h2>
                  <p>These preferences are shared with each chat message.</p>
                </div>
              </div>
              {tripLoadError && <p className="alert alert-error" role="alert">{tripLoadError}</p>}
              <form onSubmit={handleSearch} id="travel-guide-form" className="ai-guide-plan-form">
            <div className="form-group">
              <label htmlFor="guide-existing-trip">Use an existing trip (optional)</label>
              <select
                id="guide-existing-trip"
                className="form-input form-select"
                value={selectedTripId}
                onChange={selectTripContext}
                disabled={tripsLoading}
              >
                <option value="">{tripsLoading ? 'Loading your trips…' : 'Create a new plan'}</option>
                {trips.map((trip) => (
                  <option key={trip.id} value={String(trip.id)}>
                    {trip.title} · {trip.destination}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="guide-starting-location">Starting location</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <input
                    id="guide-starting-location"
                    name="startingLocation"
                    className="form-input"
                    style={{ flex: '1 1 220px' }}
                    value={form.startingLocation}
                    onChange={updateForm}
                    required
                    maxLength={120}
                    placeholder="City or region"
                    aria-describedby="guide-location-help"
                  />
                  <button
                    type="button"
                    className="btn btn-outline btn-auto"
                    onClick={handleLocationSearch}
                    disabled={locationSearchLoading || form.startingLocation.trim().length < 2}
                  >
                    {locationSearchLoading ? 'Searching…' : 'Search locations'}
                  </button>
                </div>
                <p id="guide-location-help" className="text-muted">
                  Search explicitly, then select the matching place. Locations are not looked up while you type.
                </p>
                {locationSearchError && (
                  <p className="alert alert-error" role="alert">{locationSearchError}</p>
                )}
                {locationSearchLoading && (
                  <p className="text-muted" role="status">Searching OpenStreetMap locations…</p>
                )}
                {selectedStartingLocation && (
                  <p className="alert alert-success" role="status">
                    Using {selectedStartingLocation.name}: {selectedStartingLocation.address || selectedStartingLocation.name}
                    {' '}({form.startingLatitude.toFixed(5)}, {form.startingLongitude.toFixed(5)})
                  </p>
                )}
                {locationSuggestions.length > 0 && (
                  <div className="section-card" aria-label="Starting location results" style={{ marginTop: '0.75rem' }}>
                    <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                      {locationSuggestions.map((place) => (
                        <li key={place.providerPlaceId}>
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ width: '100%', justifyContent: 'flex-start', marginBottom: '0.5rem' }}
                            onClick={() => selectStartingLocation(place)}
                          >
                            <span style={{ textAlign: 'left' }}>
                              <strong>{place.name}</strong>
                              <br />
                              <span>{place.address || 'Address details unavailable'}</span>
                              <br />
                              <small>{Number(place.latitude).toFixed(5)}, {Number(place.longitude).toFixed(5)}</small>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <small>
                      Search results © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
                        OpenStreetMap contributors
                      </a>.
                    </small>
                  </div>
                )}
              </div>
              <div className="form-group">
                <label htmlFor="guide-destination">Destination (optional)</label>
                <input
                  id="guide-destination"
                  name="destination"
                  className="form-input"
                  value={form.destination}
                  onChange={updateForm}
                  maxLength={150}
                  placeholder="Leave blank to discover destinations"
                />
              </div>
            </div>

            <div className="form-row form-row-3">
              <div className="form-group">
                <label htmlFor="guide-start-date">Travel start date</label>
                <input
                  id="guide-start-date"
                  name="startDate"
                  type="date"
                  className="form-input"
                  value={form.startDate}
                  onChange={updateForm}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="guide-end-date">Travel end date</label>
                <input
                  id="guide-end-date"
                  name="endDate"
                  type="date"
                  className="form-input"
                  value={form.endDate}
                  onChange={updateForm}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="guide-travellers">Travellers</label>
                <input
                  id="guide-travellers"
                  name="travellerCount"
                  type="number"
                  className="form-input"
                  min="1"
                  max="50"
                  value={form.travellerCount}
                  onChange={updateForm}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="guide-budget">Total budget (INR, optional)</label>
                <input
                  id="guide-budget"
                  name="budgetInr"
                  type="number"
                  className="form-input"
                  min="0"
                  step="0.01"
                  value={form.budgetInr}
                  onChange={updateForm}
                  placeholder="₹"
                />
              </div>
              <div className="form-group">
                <label htmlFor="guide-max-distance">Maximum distance (km, optional)</label>
                <input
                  id="guide-max-distance"
                  name="maxDistanceKm"
                  type="number"
                  className="form-input"
                  min="1"
                  max="20000"
                  value={form.maxDistanceKm}
                  onChange={updateForm}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="guide-interests">Interests (comma-separated)</label>
                <input
                  id="guide-interests"
                  name="interests"
                  className="form-input"
                  value={form.interests}
                  onChange={updateForm}
                  placeholder="Culture, food, nature"
                />
              </div>
              <div className="form-group">
                <label htmlFor="guide-travel-type">Travel type</label>
                <select
                  id="guide-travel-type"
                  name="travelType"
                  className="form-input form-select"
                  value={form.travelType}
                  onChange={updateForm}
                >
                  <option value="">Any travel type</option>
                  <option value="CULTURE">Culture</option>
                  <option value="NATURE">Nature</option>
                  <option value="BEACH">Beach</option>
                  <option value="CITY">City</option>
                  <option value="ADVENTURE">Adventure</option>
                  <option value="FOOD">Food</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="guide-accommodation">Accommodation preferences</label>
                <input
                  id="guide-accommodation"
                  name="accommodationPreference"
                  className="form-input"
                  value={form.accommodationPreference}
                  onChange={updateForm}
                  placeholder="Hotel, homestay, hostel..."
                />
              </div>
              <div className="form-group">
                <label htmlFor="guide-transport">Transportation preferences</label>
                <input
                  id="guide-transport"
                  name="transportationPreference"
                  className="form-input"
                  value={form.transportationPreference}
                  onChange={updateForm}
                  placeholder="Public transport, walking..."
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="guide-activities">Favourite activities (comma-separated)</label>
              <input
                id="guide-activities"
                name="favouriteActivities"
                className="form-input"
                value={form.favouriteActivities}
                onChange={updateForm}
                placeholder="Museums, hiking, local food..."
              />
            </div>

            <button type="submit" className="btn btn-primary btn-auto" disabled={loading}>
              {loading ? 'Finding options…' : 'Find matching destinations'}
              {!loading && <ArrowRight size={16} aria-hidden="true" />}
            </button>
              </form>
            </section>
          </aside>
        </div>

        {loading && <p role="status" className="loading-text">Matching destinations and generating the AI overview…</p>}
        {dataNotes.map((note) => (
          <div className="alert alert-info" role="note" key={note}>{note}</div>
        ))}
        {aiSummary && (
          <section className="section-card" aria-labelledby="ai-recommendation-summary">
            <h2 className="section-title" id="ai-recommendation-summary">AI travel overview</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
              {aiSummary}
            </p>
          </section>
        )}
        {hasSearched && !loading && recommendations.length === 0 && !error && (
          <div className="empty-state section-card">
            <p>No recommendations found for these filters. Try broadening your search.</p>
          </div>
        )}
        {recommendations.length > 0 && (
          <section aria-labelledby="recommendations-title">
            <h2 className="section-title" id="recommendations-title">Recommended for you</h2>
            <div className="dest-grid">
              {recommendations.map((recommendation) => {
                const key = recommendation.id || recommendation.providerPlaceId || recommendation.name;
                const busy = busyRecommendation === key;
                return (
                  <article className="dest-card" key={key}>
                    {recommendation.imageUrl && (
                      <img
                        src={recommendation.imageUrl}
                        alt={recommendation.imageAlt || recommendation.name}
                        loading="lazy"
                        style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                      />
                    )}
                    <h3 className="dest-name">{recommendation.name}</h3>
                    <p className="dest-country">{recommendation.country || recommendation.category || 'Place'}</p>
                    <p className="dest-desc">{recommendation.description}</p>
                    {Array.isArray(recommendation.categories) && recommendation.categories.length > 0 && (
                      <div className="attractions-list">
                        {recommendation.categories.map((category) => (
                          <span className="attraction-tag" key={category}>{category}</span>
                        ))}
                      </div>
                    )}
                    <p className="dest-meta-item">
                      {recommendation.estimatedCostInr == null
                        ? 'No reliable cost estimate available'
                        : `Estimated cost: ₹${Number(recommendation.estimatedCostInr).toLocaleString('en-IN')}`}
                    </p>
                    {recommendation.distanceKm != null && (
                      <p className="dest-meta-item">{Number(recommendation.distanceKm).toFixed(1)} km from starting location</p>
                    )}
                    <div className="dest-actions" style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                      <button
                        className="btn btn-primary btn-auto"
                        type="button"
                        disabled={busy}
                        onClick={() => handleAddToTrip(recommendation)}
                      >
                        <MapPin size={15} aria-hidden="true" /> Add to Trip
                      </button>
                      {recommendation.id && (
                        <button
                          className="btn btn-outline btn-auto"
                          type="button"
                          disabled={busy}
                          onClick={() => handleSaveFavorite(recommendation)}
                          aria-label={`Save ${recommendation.name} to favourites`}
                        >
                          <Heart size={15} aria-hidden="true" /> Save
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default TravelGuide;

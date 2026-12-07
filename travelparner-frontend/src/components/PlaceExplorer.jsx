import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ExternalLink, Heart, MapPin, Search } from 'lucide-react';
import Navbar from './Navbar';
import TripMap from './TripMap';
import {
  getSavedPlaces,
  removeSavedPlace,
  savePlace,
  searchPlaces,
} from '../services/travelGuide.service';

const PlaceExplorer = () => {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [places, setPlaces] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [savedPlaces, setSavedPlaces] = useState(new Map());
  const [savedLoading, setSavedLoading] = useState(true);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    let active = true;
    getSavedPlaces()
      .then((saved) => {
        if (active) {
          setSavedPlaces(new Map(
            saved
              .filter((place) => place.providerPlaceId && place.id != null)
              .map((place) => [place.providerPlaceId, place.id]),
          ));
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Could not load your saved places.');
        }
      })
      .finally(() => {
        if (active) setSavedLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = async (event) => {
    event.preventDefault();
    const searchTerm = query.trim();
    if (searchTerm.length < 2) {
      setError('Enter at least two characters to search.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');
    setSelectedPlace(null);
    try {
      const results = await searchPlaces({ q: searchTerm });
      setPlaces(Array.isArray(results) ? results : []);
      setSearched(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Place search is temporarily unavailable.');
      setPlaces([]);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (place) => {
    setSavingId(place.providerPlaceId);
    setError('');
    setMessage('');
    try {
      const savedPlace = await savePlace({
        providerPlaceId: place.providerPlaceId,
        name: place.name,
        description: place.description,
        category: place.category,
        latitude: place.latitude,
        longitude: place.longitude,
        imageUrl: place.imageUrl,
        providerUrl: place.sourceUrl,
      });
      if (savedPlace?.id == null) {
        throw new Error('The saved place response did not include its ID.');
      }
      setSavedPlaces((current) => new Map(current).set(place.providerPlaceId, savedPlace.id));
      setMessage(`${place.name} was saved to your places.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not save this place.');
    } finally {
      setSavingId(null);
    }
  };

  const handleUnsave = async (place) => {
    const savedPlaceId = savedPlaces.get(place.providerPlaceId);
    setSavingId(place.providerPlaceId);
    setError('');
    setMessage('');
    try {
      await removeSavedPlace(savedPlaceId);
      setSavedPlaces((current) => {
        const updated = new Map(current);
        updated.delete(place.providerPlaceId);
        return updated;
      });
      setMessage(`${place.name} was removed from your saved places.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not remove this saved place.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="page-root">
      <Navbar />
      <main className="page-content places-explorer-page">
        <header className="page-header">
          <div>
            <h1 className="page-title">Explore Places</h1>
            <p className="page-subtitle">Find real places by name or destination, explore their map locations, and save favorites.</p>
          </div>
        </header>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {message && <div className="alert alert-success" role="status">{message}</div>}

        <div className="places-workspace">
          <section className="places-discovery-panel">
            <form onSubmit={handleSearch} className="places-search section-card">
              <div className="form-group">
                <label htmlFor="place-search">Place or destination</label>
                <div className="places-search-controls">
                  <input
                    id="place-search"
                    className="form-input"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    maxLength={120}
                    minLength={2}
                    placeholder="Try Chennai, Ooty, or a landmark"
                    required
                  />
                  <button type="submit" className="btn btn-primary btn-auto" disabled={loading}>
                    <Search size={16} aria-hidden="true" />
                    {loading ? 'Searching…' : 'Search'}
                  </button>
                </div>
              </div>
              <p className="text-muted">
                Search results and map coordinates come from OpenStreetMap. Searches run only when submitted.
              </p>
            </form>

            {loading && <p className="loading-text" role="status">Searching OpenStreetMap…</p>}
            {searched && !loading && places.length === 0 && !error && (
              <div className="empty-state section-card">No places found. Try a broader search or a nearby destination.</div>
            )}
            {places.length > 0 && (
              <section aria-label="Place search results" className="places-results">
                <div className="places-results-heading">
                  <h2>Search results</h2>
                  <span>{places.length} {places.length === 1 ? 'place' : 'places'}</span>
                </div>
                {places.map((place) => {
                  const savedPlaceId = savedPlaces.get(place.providerPlaceId);
                  const saved = savedPlaceId != null;
                  const selected = selectedPlace?.providerPlaceId === place.providerPlaceId;
                  return (
                    <article
                      className={`place-result-card${selected ? ' place-result-card--selected' : ''}`}
                      key={place.providerPlaceId}
                    >
                      {place.imageUrl ? (
                        <img className="place-result-photo" src={place.imageUrl} alt={place.name} loading="lazy" />
                      ) : (
                        <div className="place-result-photo place-result-photo--empty" aria-label="No place photo available">
                          <MapPin size={20} aria-hidden="true" />
                          <span>No photo available</span>
                        </div>
                      )}
                      <div className="place-result-content">
                        <div className="place-result-title-row">
                          <h3>{place.name}</h3>
                          {place.category && <span className="place-category">{place.category}</span>}
                        </div>
                        {place.address && <p className="place-result-address">{place.address}</p>}
                        {place.description && <p className="place-result-description">{place.description}</p>}
                        <p className="place-result-coordinates">
                          <MapPin size={13} aria-hidden="true" />
                          <span>Coordinates: {Number(place.latitude).toFixed(5)}, {Number(place.longitude).toFixed(5)}</span>
                        </p>
                        {place.distanceKm != null && (
                          <p className="place-result-distance">{Number(place.distanceKm).toFixed(1)} km away</p>
                        )}
                        <div className="place-result-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-auto"
                            onClick={() => setSelectedPlace(place)}
                            aria-pressed={selected}
                          >
                            <MapPin size={15} aria-hidden="true" />
                            {selected ? 'Selected on map' : 'Show on map'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-auto"
                            onClick={() => (saved ? handleUnsave(place) : handleSave(place))}
                            disabled={savedLoading || savingId === place.providerPlaceId}
                          >
                            <Heart size={15} aria-hidden="true" />
                            {savedLoading
                              ? 'Loading saved status…'
                              : savingId === place.providerPlaceId
                              ? (saved ? 'Removing…' : 'Saving…')
                              : (saved ? 'Unsave place' : 'Save place')}
                          </button>
                          {place.sourceUrl && (
                            <a className="btn btn-outline btn-auto" href={place.sourceUrl} target="_blank" rel="noreferrer">
                              <ExternalLink size={15} aria-hidden="true" /> OpenStreetMap
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </section>

          <section className="places-map-panel" aria-label="Interactive places map">
            {places.length > 0 ? (
              <TripMap
                places={places}
                selectedPlace={selectedPlace}
                onPlaceSelect={setSelectedPlace}
                showSearch={false}
                showEmptyMessage={false}
              />
            ) : (
              <div className="places-map-placeholder section-card">
                <MapPin size={30} aria-hidden="true" />
                <h2>{loading ? 'Finding places' : 'Places map'}</h2>
                <p>{loading
                  ? 'Real OpenStreetMap results and coordinates will appear here.'
                  : 'Search for a destination or place to see its real map location and nearby results.'}</p>
                {loading && <span className="loading-text">Loading map results…</span>}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};

export default PlaceExplorer;

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import {
  Calendar,
  Compass,
  Globe,
  Heart,
  MapPin,
  Search,
  Sparkles,
  Thermometer,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import userService from '../services/user.service';
import { getDestinations, searchDestinations } from '../services/trip.service';
import DestinationPhoto from './DestinationPhoto';
import Navbar from './Navbar';
import WeatherWidget from './WeatherWidget';

const normalize = (value) => String(value || '').trim().toLocaleLowerCase();

const getCategories = (destination) => {
  const categories = destination?.categories;
  const values = Array.isArray(categories) ? categories : String(categories || '').split(',');
  return values.map((value) => String(value).trim()).filter(Boolean);
};

const getOptions = (destinations, getValue) => {
  const options = new Map();
  destinations.forEach((destination) => {
    const values = getValue(destination);
    values.forEach((value) => {
      const label = String(value || '').trim();
      const key = normalize(label);
      if (key && !options.has(key)) options.set(key, label);
    });
  });
  return [...options.values()].sort((left, right) => left.localeCompare(right));
};

const Destinations = () => {
  const { currentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [destinations, setDestinations] = useState([]);
  const [searchResults, setSearchResults] = useState(null);
  const [favorites, setFavorites] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchError, setSearchError] = useState('');
  const [favoriteError, setFavoriteError] = useState('');
  const [search, setSearch] = useState(() => new URLSearchParams(location.search).get('q') || '');
  const [stateFilter, setStateFilter] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState(null);
  const searchRequestId = useRef(0);

  useEffect(() => {
    let active = true;
    const favoritesRequest = currentUser
      ? userService.getFavorites()
      : Promise.resolve({ data: [] });

    Promise.allSettled([getDestinations(), favoritesRequest])
      .then(([destinationsResult, favoritesResult]) => {
        if (!active) return;

        if (destinationsResult.status === 'fulfilled'
            && Array.isArray(destinationsResult.value)) {
          setDestinations(destinationsResult.value);
          setError('');
        } else {
          setError(destinationsResult.reason?.response?.data?.message
            || 'Failed to load destinations.');
        }

        if (favoritesResult.status === 'fulfilled'
            && Array.isArray(favoritesResult.value?.data)) {
          setFavorites(new Set(favoritesResult.value.data.map((favorite) => favorite.id)));
          setFavoriteError('');
        } else if (currentUser) {
          setFavoriteError(favoritesResult.reason?.response?.data?.message
            || 'Could not load destination favourites.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentUser]);

  useEffect(() => {
    setSearch(new URLSearchParams(location.search).get('q') || '');
  }, [location.search]);

  useEffect(() => {
    const query = search.trim();
    const requestId = ++searchRequestId.current;
    let active = true;

    if (!query) {
      setSearchResults(null);
      setSearchError('');
      setSearching(false);
      return () => {
        active = false;
      };
    }

    setSearchResults(null);
    setSearchError('');
    setSearching(true);
    const timeoutId = window.setTimeout(async () => {
      try {
        const results = await searchDestinations(query);
        if (!active || requestId !== searchRequestId.current) return;
        if (!Array.isArray(results)) {
          throw new Error('Destination search returned an invalid response.');
        }
        setSearchResults(results);
      } catch (requestError) {
        if (active && requestId === searchRequestId.current) {
          setSearchError(requestError.response?.data?.message
            || requestError.message
            || 'Search failed.');
          setSearchResults([]);
        }
      } finally {
        if (active && requestId === searchRequestId.current) setSearching(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [search]);

  useEffect(() => {
    if (!selected) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setSelected(null);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [selected]);

  const states = useMemo(
    () => getOptions(destinations, (destination) => [destination.state]),
    [destinations],
  );
  const countries = useMemo(
    () => getOptions(destinations, (destination) => [destination.country]),
    [destinations],
  );
  const categories = useMemo(
    () => getOptions(destinations, getCategories),
    [destinations],
  );

  const resultSet = search.trim() ? searchResults || [] : destinations;
  const visibleDestinations = resultSet.filter((destination) => (
    (!stateFilter || normalize(destination.state) === normalize(stateFilter))
    && (!countryFilter || normalize(destination.country) === normalize(countryFilter))
    && (!categoryFilter || getCategories(destination)
      .some((category) => normalize(category) === normalize(categoryFilter)))
  ));
  const hasFilters = Boolean(search.trim() || stateFilter || countryFilter || categoryFilter);
  const selectedLocation = selected
    ? [selected.name, selected.state, selected.country].filter(Boolean).join(', ')
    : '';

  const handleToggleFavorite = async (destinationId, event) => {
    event.stopPropagation();
    if (!currentUser) {
      setFavoriteError('Sign in to save destination favourites.');
      return;
    }

    setFavoriteError('');
    try {
      const response = await userService.toggleFavorite(destinationId);
      const isFavorite = response.data.favorited;
      setFavorites((previous) => {
        const next = new Set(previous);
        if (isFavorite) next.add(destinationId);
        else next.delete(destinationId);
        return next;
      });
    } catch (requestError) {
      setFavoriteError(requestError.response?.data?.message
        || 'Could not update this destination favourite.');
    }
  };

  const clearFilters = () => {
    setStateFilter('');
    setCountryFilter('');
    setCategoryFilter('');
    setSearch('');
    navigate('/destinations', { replace: true });
  };

  const renderFavoriteButton = (destination) => {
    const isFavorite = favorites.has(destination.id);
    return (
      <button
        type="button"
        className="destination-favorite-button"
        onClick={(event) => handleToggleFavorite(destination.id, event)}
        title={isFavorite ? 'Remove Favorite' : 'Bookmark Favorite'}
        aria-label={`${isFavorite ? 'Remove' : 'Save'} ${destination.name} ${isFavorite ? 'from' : 'to'} favorites`}
      >
        <Heart
          size={19}
          fill={isFavorite ? 'var(--accent-danger)' : 'none'}
          color={isFavorite ? 'var(--accent-danger)' : 'currentColor'}
          aria-hidden="true"
        />
      </button>
    );
  };

  return (
    <div className="page-root">
      <Navbar />
      <main className="page-content destinations-page">
        <header className="destinations-hero">
          <div>
            <p className="dashboard-eyebrow">Find your next favorite place</p>
            <h1 className="page-title">Explore destinations</h1>
            <p className="page-subtitle">
              Browse real places, compare travel details, and follow the sights that interest you.
            </p>
          </div>
          <div className="destinations-hero-mark" aria-hidden="true">
            <Globe size={34} />
          </div>
        </header>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {favoriteError && <div className="alert alert-error" role="alert">{favoriteError}</div>}
        {searchError && <div className="alert alert-error" role="alert">{searchError}</div>}

        <section className="destinations-controls" aria-label="Search and filter destinations">
          <label className="destinations-search">
            <Search size={19} aria-hidden="true" />
            <input
              id="search-destinations-input"
              aria-label="Search destinations"
              type="search"
              placeholder="Search by destination, state, or country"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {searching && <span className="spinner" role="status" aria-label="Searching destinations" />}
          </label>

          <label className="destinations-filter">
            <span>State</span>
            <select
              className="form-input"
              aria-label="Filter by state"
              value={stateFilter}
              onChange={(event) => setStateFilter(event.target.value)}
            >
              <option value="">All states</option>
              {states.map((state) => <option key={state} value={state}>{state}</option>)}
            </select>
          </label>

          <label className="destinations-filter">
            <span>Country</span>
            <select
              className="form-input"
              aria-label="Filter by country"
              value={countryFilter}
              onChange={(event) => setCountryFilter(event.target.value)}
            >
              <option value="">All countries</option>
              {countries.map((country) => <option key={country} value={country}>{country}</option>)}
            </select>
          </label>

          <label className="destinations-filter">
            <span>Category</span>
            <select
              className="form-input"
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </option>
              ))}
            </select>
          </label>

          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-auto destinations-clear" onClick={clearFilters}>
              <X size={15} aria-hidden="true" /> Clear filters
            </button>
          )}
        </section>

        <div className="destinations-results-header">
          <p role="status">
            {searching
              ? 'Searching destinations…'
              : `${visibleDestinations.length} ${visibleDestinations.length === 1 ? 'destination' : 'destinations'}`}
          </p>
          <span>Photos and details are provided by the destination catalogue.</span>
        </div>

        {loading ? (
          <div className="loading-text" role="status">Loading destinations…</div>
        ) : searching && searchResults === null ? (
          <div className="loading-text" role="status">Searching destinations…</div>
        ) : visibleDestinations.length === 0 ? (
          <div className="empty-state destinations-empty">
            <Compass size={30} aria-hidden="true" />
            <h2>{error ? 'Destinations are unavailable' : 'No destinations found'}</h2>
            <p>
              {searchError
                ? 'Try again when destination search is available.'
                : 'Try another search or remove one or more filters.'}
            </p>
            {hasFilters && (
              <button type="button" className="btn btn-outline btn-auto" onClick={clearFilters}>
                Clear search and filters
              </button>
            )}
          </div>
        ) : (
          <div className="dest-grid">
            {visibleDestinations.map((destination) => {
              const destinationLocation = [destination.name, destination.state, destination.country]
                .filter(Boolean)
                .join(', ');
              const attractionList = String(destination.popularAttractions || '')
                .split(',')
                .map((attraction) => attraction.trim())
                .filter(Boolean);

              return (
                <article className="dest-card" key={destination.id} id={`destination-card-${destination.id}`}>
                  <figure className="dest-card-media">
                    <DestinationPhoto destination={destination} />
                    <figcaption className="dest-photo-overlay">
                      <span><MapPin size={14} aria-hidden="true" /> {destination.state || destination.country}</span>
                    </figcaption>
                    {destination.imageAttribution && destination.imageSourceUrl && (
                      <figcaption className="dest-photo-credit">
                        Photo: <a href={destination.imageSourceUrl} target="_blank" rel="noreferrer">
                          {destination.imageAttribution}
                        </a>
                      </figcaption>
                    )}
                  </figure>

                  <div className="dest-card-body">
                    <div className="dest-card-header">
                      <div>
                        <h2 className="dest-name">{destination.name}</h2>
                        <p className="dest-country">
                          <Globe size={14} aria-hidden="true" />
                          {[destination.state, destination.country].filter(Boolean).join(', ')}
                        </p>
                      </div>
                      {renderFavoriteButton(destination)}
                    </div>

                    {destination.description && <p className="dest-desc">{destination.description}</p>}

                    <div className="dest-meta">
                      {destination.bestTimeToVisit && (
                        <span className="dest-meta-item">
                          <Calendar size={14} aria-hidden="true" /> {destination.bestTimeToVisit}
                        </span>
                      )}
                      {destination.climate && (
                        <span className="dest-meta-item">
                          <Thermometer size={14} aria-hidden="true" /> {destination.climate}
                        </span>
                      )}
                    </div>

                    {getCategories(destination).length > 0 && (
                      <div className="dest-category-list" aria-label={`${destination.name} categories`}>
                        {getCategories(destination).map((category) => (
                          <span className="dest-tag" key={category}>{category}</span>
                        ))}
                      </div>
                    )}

                    {attractionList.length > 0 && (
                      <div className="dest-attractions">
                        <h3><Sparkles size={15} aria-hidden="true" /> Popular attractions</h3>
                        <div className="dest-attraction-preview">
                          {attractionList.slice(0, 3).map((attraction) => (
                            <span className="attraction-tag" key={attraction}>{attraction}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="dest-card-actions">
                      <Link
                        className="btn btn-primary btn-auto"
                        to={`/destinations/${destination.id}`}
                        aria-label={`Explore details for ${destination.name}`}
                      >
                        Explore destination
                      </Link>
                      <button
                        type="button"
                        className="btn btn-outline btn-auto"
                        aria-label={`Quick view ${destination.name}`}
                        onClick={() => setSelected(destination)}
                      >
                        Quick view
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {selected && (
          <div className="modal-overlay" onClick={() => setSelected(null)}>
            <section
              className="modal destination-quick-view"
              role="dialog"
              aria-modal="true"
              aria-labelledby="destination-quick-view-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <p className="dashboard-eyebrow">Destination details</p>
                  <h2 className="modal-title" id="destination-quick-view-title">{selected.name}</h2>
                </div>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setSelected(null)}
                  aria-label="Close destination details"
                  id="close-destination-modal"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="modal-body">
                <figure className="destination-quick-view-photo">
                  <DestinationPhoto destination={selected} loading="eager" />
                  {selected.imageAttribution && selected.imageSourceUrl && (
                    <figcaption className="dest-photo-credit">
                      Photo: <a href={selected.imageSourceUrl} target="_blank" rel="noreferrer">
                        {selected.imageAttribution}
                      </a>
                    </figcaption>
                  )}
                </figure>
                <p className="destination-quick-view-location">
                  <Globe size={15} aria-hidden="true" />
                  {[selected.state, selected.country].filter(Boolean).join(', ')}
                </p>
                {selected.description && <p className="destination-quick-view-description">{selected.description}</p>}
                <div className="destination-quick-view-facts">
                  {selected.bestTimeToVisit && (
                    <p><Calendar size={15} aria-hidden="true" /><strong>Best time</strong> {selected.bestTimeToVisit}</p>
                  )}
                  {selected.climate && (
                    <p><Thermometer size={15} aria-hidden="true" /><strong>Climate</strong> {selected.climate}</p>
                  )}
                </div>
                {String(selected.popularAttractions || '').trim() && (
                  <section className="destination-quick-view-attractions">
                    <h3>Popular attractions</h3>
                    <div className="attractions-list">
                      {String(selected.popularAttractions).split(',').map((attraction) => attraction.trim())
                        .filter(Boolean)
                        .map((attraction) => (
                          <span className="attraction-tag" key={attraction}>{attraction}</span>
                        ))}
                    </div>
                  </section>
                )}
                <WeatherWidget destinationName={selectedLocation} />
                <div className="destination-quick-view-actions">
                  {renderFavoriteButton(selected)}
                  <Link className="btn btn-primary btn-auto" to={`/destinations/${selected.id}`}>
                    Open destination <MapPin size={15} aria-hidden="true" />
                  </Link>
                  <Link
                    className="btn btn-outline btn-auto"
                    to={`/places?q=${encodeURIComponent(selectedLocation)}`}
                  >
                    Explore nearby places
                  </Link>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

export default Destinations;

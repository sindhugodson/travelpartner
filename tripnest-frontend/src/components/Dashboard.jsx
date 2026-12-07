import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  Compass,
  Map,
  MapPin,
  Plane,
  Search,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getSavedPlaces } from '../services/travelGuide.service';
import { getDestinations, getTripStats, getTrips } from '../services/trip.service';
import DestinationPhoto from './DestinationPhoto';
import Navbar from './Navbar';

const localDateKey = (value) => {
  if (!value) return '';
  if (typeof value === 'string') return value.slice(0, 10);

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
};

const formatDate = (value) => {
  const dateKey = localDateKey(value);
  if (!dateKey) return '';
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
    .format(new Date(year, month - 1, day));
};

const formatTripDates = (trip) => {
  const start = formatDate(trip.startDate);
  const end = formatDate(trip.endDate);
  if (!start) return 'Dates not set';
  return end && end !== start ? `${start} – ${end}` : start;
};

const getStatusBadge = (status) => {
  const statusStyles = {
    PLANNED: ['badge-planned', 'Planned'],
    ONGOING: ['badge-ongoing', 'Ongoing'],
    COMPLETED: ['badge-completed', 'Completed'],
    CANCELLED: ['badge-cancelled', 'Cancelled'],
  };
  const [className, label] = statusStyles[status] || ['badge-activity', status || 'Status unknown'];
  return <span className={`badge ${className}`}>{label}</span>;
};

const Dashboard = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [trips, setTrips] = useState(null);
  const [savedPlaces, setSavedPlaces] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [destinationSearch, setDestinationSearch] = useState('');

  useEffect(() => {
    let active = true;

    const fetchData = async () => {
      const results = await Promise.allSettled([
        getTripStats(),
        getTrips(),
        getSavedPlaces(),
        getDestinations(),
      ]);
      if (!active) return;

      const failures = [];
      if (results[0].status === 'fulfilled' && results[0].value) {
        setStats(results[0].value);
      } else {
        failures.push('trip statistics');
      }

      if (results[1].status === 'fulfilled' && Array.isArray(results[1].value)) {
        setTrips(results[1].value);
      } else {
        setTrips(null);
        failures.push('trips');
      }

      if (results[2].status === 'fulfilled' && Array.isArray(results[2].value)) {
        setSavedPlaces(results[2].value);
      } else {
        setSavedPlaces(null);
        failures.push('saved places');
      }

      if (results[3].status === 'fulfilled' && Array.isArray(results[3].value)) {
        setDestinations(results[3].value);
      } else {
        setDestinations([]);
        failures.push('destinations');
      }

      setError(failures.length
        ? `Could not load ${failures.join(', ')}. Data that loaded successfully is still shown.`
        : '');
      setLoading(false);
    };

    fetchData();
    return () => {
      active = false;
    };
  }, []);

  const today = localDateKey(new Date());
  const upcomingTrips = useMemo(() => (trips || [])
    .filter((trip) => trip.status === 'PLANNED'
      && localDateKey(trip.startDate)
      && localDateKey(trip.startDate) >= today)
    .sort((left, right) => localDateKey(left.startDate).localeCompare(localDateKey(right.startDate)))
    .slice(0, 3), [today, trips]);

  const recentTrips = useMemo(() => (trips || [])
    .slice()
    .sort((left, right) => localDateKey(right.startDate).localeCompare(localDateKey(left.startDate)))
    .slice(0, 3), [trips]);

  const recommendedDestinations = useMemo(() => destinations
    .slice()
    .sort((left, right) => {
      const completeness = (destination) => Number(Boolean(destination.imageUrl))
        + Number(Boolean(destination.description))
        + Number(Boolean(destination.popularAttractions));
      return completeness(right) - completeness(left)
        || String(left.name).localeCompare(String(right.name));
    })
    .slice(0, 3), [destinations]);

  if (!currentUser) return null;

  const firstName = currentUser.firstName || currentUser.username || 'traveler';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const heroDestination = destinations.find((destination) => destination.imageUrl) || null;
  const statItems = [
    { label: 'Total trips', value: stats?.totalTrips ?? '—', Icon: Map },
    { label: 'Upcoming', value: trips === null ? '—' : upcomingTrips.length, Icon: CalendarDays },
    { label: 'In progress', value: stats?.ongoingTrips ?? '—', Icon: Plane },
    { label: 'Completed', value: stats?.completedTrips ?? '—', Icon: CheckCircle2 },
    { label: 'Saved places', value: savedPlaces?.length ?? '—', Icon: Bookmark },
  ];

  const handleDestinationSearch = (event) => {
    event.preventDefault();
    const query = destinationSearch.trim();
    navigate(query
      ? `/destinations?q=${encodeURIComponent(query)}`
      : '/destinations');
  };

  const renderTrips = (items, emptyTitle, emptyDescription) => {
    if (trips === null) {
      return <div className="state-panel state-panel--error">Trips could not be loaded.</div>;
    }
    if (items.length === 0) {
      return (
        <div className="empty-state dashboard-empty-state">
          <CalendarDays size={28} aria-hidden="true" />
          <h3>{emptyTitle}</h3>
          <p>{emptyDescription}</p>
          <Link className="btn btn-outline btn-auto" to="/trips/new">Plan a trip</Link>
        </div>
      );
    }

    return (
      <div className="dashboard-trip-list">
        {items.map((trip) => (
          <article className="dashboard-trip-card" key={trip.id}>
            <div className="dashboard-trip-icon"><MapPin size={18} aria-hidden="true" /></div>
            <div className="dashboard-trip-info">
              <h3>{trip.title || trip.destination}</h3>
              <p>{trip.destination}</p>
              <span>{formatTripDates(trip)}</span>
            </div>
            {getStatusBadge(trip.status)}
            <Link
              className="dashboard-trip-link"
              to={`/trips/${trip.id}`}
              aria-label={`View ${trip.title || trip.destination}`}
            >
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
    );
  };

  return (
    <div className="page-root">
      <Navbar />
      <main className="page-content dashboard-page">
        <section className="dashboard-hero" aria-labelledby="dashboard-welcome-heading">
          <div className="dashboard-hero-copy">
            <p className="dashboard-eyebrow">{greeting}, {firstName}</p>
            <h1 id="dashboard-welcome-heading">Make room for your next adventure.</h1>
            <p className="dashboard-hero-description">
              Pick a place, shape your itinerary, and keep every trip detail together.
            </p>
            <form className="dashboard-search" onSubmit={handleDestinationSearch}>
              <Search size={19} aria-hidden="true" />
              <input
                aria-label="Search destinations"
                placeholder="Where would you like to go?"
                value={destinationSearch}
                onChange={(event) => setDestinationSearch(event.target.value)}
              />
              <button className="btn btn-primary" type="submit">Search</button>
            </form>
            <div className="dashboard-hero-actions">
              <Link className="btn btn-primary btn-auto" to="/trips/new">
                Plan a trip <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link className="dashboard-text-link" to="/destinations">
                Browse destinations
              </Link>
            </div>
          </div>
          <figure className="dashboard-hero-photo">
            {heroDestination ? (
              <>
                <DestinationPhoto destination={heroDestination} loading="eager" />
                <figcaption>
                  <span><MapPin size={15} aria-hidden="true" /> {heroDestination.name}, {heroDestination.state || heroDestination.country}</span>
                  {heroDestination.imageAttribution && heroDestination.imageSourceUrl && (
                    <a href={heroDestination.imageSourceUrl} target="_blank" rel="noreferrer">
                      Photo: {heroDestination.imageAttribution}
                    </a>
                  )}
                </figcaption>
              </>
            ) : (
              <div className="destination-photo-fallback dashboard-hero-photo-empty">
                <Compass size={28} aria-hidden="true" />
                <span>Destination photography is unavailable.</span>
              </div>
            )}
          </figure>
        </section>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        {loading ? (
          <div className="dashboard-loading" role="status">
            <span className="spinner" aria-hidden="true" />
            <span>Loading your trips and saved places…</span>
          </div>
        ) : (
          <>
            <section className="dashboard-stats" aria-label="Your travel statistics">
              {statItems.map(({ label, value, Icon }) => (
                <article className="stat-card dashboard-stat-card" key={label}>
                  <span className="dashboard-stat-icon"><Icon size={19} aria-hidden="true" /></span>
                  <strong className="stat-number">{value}</strong>
                  <span className="stat-label">{label}</span>
                </article>
              ))}
            </section>

            <section className="dashboard-section" aria-labelledby="dashboard-discover-heading">
              <div className="dashboard-section-header">
                <div>
                  <p className="dashboard-eyebrow">Ideas for your next trip</p>
                  <h2 id="dashboard-discover-heading">Recommended destinations</h2>
                </div>
                <Link className="dashboard-text-link" to="/destinations">
                  See all destinations <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
              {recommendedDestinations.length === 0 ? (
                <div className="empty-state dashboard-empty-state">
                  <Compass size={28} aria-hidden="true" />
                  <p>Destinations are not available right now.</p>
                </div>
              ) : (
                <div className="dashboard-destination-grid">
                  {recommendedDestinations.map((destination) => (
                    <Link
                      className="dashboard-destination-card"
                      to={`/destinations/${destination.id}`}
                      key={destination.id}
                    >
                      <DestinationPhoto destination={destination} />
                      <span className="dashboard-destination-label">
                        <strong>{destination.name}</strong>
                        <span>{[destination.state, destination.country].filter(Boolean).join(', ')}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <div className="dashboard-two-column">
              <section className="section-card dashboard-section-card" aria-labelledby="dashboard-upcoming-heading">
                <div className="dashboard-section-header">
                  <div>
                    <p className="dashboard-eyebrow">On the horizon</p>
                    <h2 id="dashboard-upcoming-heading">Upcoming trips</h2>
                  </div>
                  <Link className="dashboard-icon-link" to="/trips" aria-label="View all trips">
                    <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                </div>
                {renderTrips(upcomingTrips, 'No upcoming trips', 'Your next trip will appear here.')}
              </section>

              <section className="section-card dashboard-section-card" aria-labelledby="dashboard-recent-heading">
                <div className="dashboard-section-header">
                  <div>
                    <p className="dashboard-eyebrow">Your travel history</p>
                    <h2 id="dashboard-recent-heading">Recent trips</h2>
                  </div>
                  <Link className="dashboard-icon-link" to="/trips" aria-label="View all trips">
                    <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                </div>
                {renderTrips(recentTrips, 'No trips yet', 'Start planning your first adventure.')}
              </section>
            </div>

            <div className="dashboard-two-column dashboard-bottom-grid">
              <section className="section-card dashboard-section-card" aria-labelledby="dashboard-actions-heading">
                <div className="dashboard-section-header">
                  <div>
                    <p className="dashboard-eyebrow">Make it happen</p>
                    <h2 id="dashboard-actions-heading">Quick actions</h2>
                  </div>
                </div>
                <div className="dashboard-quick-actions">
                  <Link to="/trips/new" className="dashboard-quick-action">
                    <span><Plane size={19} aria-hidden="true" /></span>
                    <strong>Plan a trip</strong>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link to="/destinations" className="dashboard-quick-action">
                    <span><Compass size={19} aria-hidden="true" /></span>
                    <strong>Explore destinations</strong>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link to="/ai-guide" className="dashboard-quick-action">
                    <span><Sparkles size={19} aria-hidden="true" /></span>
                    <strong>Ask the travel guide</strong>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link to="/places" className="dashboard-quick-action">
                    <span><MapPin size={19} aria-hidden="true" /></span>
                    <strong>Find nearby places</strong>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </section>

              <section className="section-card dashboard-section-card" aria-labelledby="dashboard-saved-heading">
                <div className="dashboard-section-header">
                  <div>
                    <p className="dashboard-eyebrow">Places worth keeping</p>
                    <h2 id="dashboard-saved-heading">Saved places</h2>
                  </div>
                  <Link className="dashboard-icon-link" to="/saved-places" aria-label="View saved places">
                    <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                </div>
                {savedPlaces === null ? (
                  <div className="state-panel state-panel--error">Saved places could not be loaded.</div>
                ) : savedPlaces.length === 0 ? (
                  <div className="empty-state dashboard-empty-state">
                    <Bookmark size={26} aria-hidden="true" />
                    <p>No saved places yet.</p>
                    <Link className="btn btn-outline btn-auto" to="/places">Explore places</Link>
                  </div>
                ) : (
                  <div className="dashboard-saved-list">
                    {savedPlaces.slice(0, 3).map((place) => (
                      <Link
                        className="dashboard-saved-place"
                        to={`/places?q=${encodeURIComponent(place.name)}`}
                        key={place.id}
                      >
                        <span className="dashboard-saved-icon"><MapPin size={17} aria-hidden="true" /></span>
                        <span className="dashboard-saved-copy">
                          <strong>{place.name}</strong>
                          {place.category && <span>{place.category}</span>}
                        </span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;

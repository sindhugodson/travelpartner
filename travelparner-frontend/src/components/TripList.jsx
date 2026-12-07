import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import Navbar from './Navbar';
import DestinationPhoto from './DestinationPhoto';
import { useAuth } from '../context/AuthContext';
import { deleteTrip, getDestinations, getTrips } from '../services/trip.service';

/**
 * TripList — displays all trips for the current user with search and filter.
 */
const STATUS_OPTIONS = ['ALL', 'PLANNED', 'ONGOING', 'COMPLETED', 'CANCELLED'];
const normalize = (value) => String(value || '').trim().toLocaleLowerCase();

const TripList = () => {
  const { currentUser } = useAuth();
  const [trips, setTrips] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchTrips();
  }, []);

  useEffect(() => {
    let result = trips;
    if (statusFilter !== 'ALL') {
      result = result.filter((t) => t.status === statusFilter);
    }
    if (search.trim()) {
      const q = normalize(search);
      result = result.filter(
        (t) =>
          normalize(t.title).includes(q) ||
          normalize(t.destination).includes(q)
      );
    }
    setFiltered(result);
  }, [trips, search, statusFilter]);

  const fetchTrips = async () => {
    setLoading(true);
    setError('');
    setPhotoError('');
    const [tripsResult, destinationsResult] = await Promise.allSettled([
      getTrips(),
      getDestinations(),
    ]);

    if (tripsResult.status === 'fulfilled' && Array.isArray(tripsResult.value)) {
      setTrips(tripsResult.value);
    } else {
      setTrips([]);
      setError(tripsResult.status === 'rejected'
        ? tripsResult.reason?.response?.data?.message || 'Failed to load trips.'
        : 'Trip service returned an invalid trip list.');
    }

    if (destinationsResult.status === 'fulfilled' && Array.isArray(destinationsResult.value)) {
      setDestinations(destinationsResult.value);
    } else {
      setDestinations([]);
      setPhotoError('Destination photographs could not be loaded.');
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this trip?')) return;
    setDeletingId(id);
    setError('');
    try {
      await deleteTrip(id);
      setTrips((prev) => prev.filter((t) => t.id !== id));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Failed to delete trip.');
    } finally {
      setDeletingId(null);
    }
  };

  const getDestinationPhoto = (trip) => {
    if (trip.imageUrl) {
      return { name: trip.destination, country: '', imageUrl: trip.imageUrl };
    }
    const destination = destinations.find((item) => {
      const name = normalize(item.name);
      const tripDestination = normalize(trip.destination);
      return name.length > 2
        && (tripDestination === name || tripDestination.startsWith(`${name},`)
          || tripDestination.includes(name));
    });
    return destination || { name: trip.destination, country: '' };
  };

  const getStatusClass = (status) => {
    const map = { PLANNED: 'badge-planned', ONGOING: 'badge-ongoing', COMPLETED: 'badge-completed', CANCELLED: 'badge-cancelled' };
    return `badge ${map[status] || ''}`;
  };

  return (
    <div className="page-root">
      <Navbar />
      <div className="page-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Trips</h1>
            <p className="page-subtitle">{trips.length} trip{trips.length !== 1 ? 's' : ''} total</p>
          </div>
          <Link to="/trips/new" className="btn btn-primary btn-auto" id="triplist-new-trip-btn">
            + New Trip
          </Link>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
            {trips.length === 0 && (
              <button type="button" className="btn btn-outline btn-auto" onClick={fetchTrips}>
                Retry
              </button>
            )}
          </div>
        )}
        {photoError && <p className="text-muted" role="status">{photoError}</p>}

        {/* Filters */}
        <div className="filter-bar">
          <input
            id="trip-search-input"
            type="text"
            className="form-input filter-search"
            placeholder="Search trips..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="filter-tabs">
            {STATUS_OPTIONS.map((s) => (
              <button
                key={s}
                id={`filter-${s.toLowerCase()}`}
                className={`filter-tab${statusFilter === s ? ' active' : ''}`}
                onClick={() => setStatusFilter(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Trip Cards */}
        {loading ? (
          <div className="loading-text" role="status">Loading trips...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state section-card">
            <p>No trips found. <Link to="/trips/new" className="link">Create your first trip!</Link></p>
          </div>
        ) : (
          <div className="trip-grid">
            {filtered.map((trip) => (
              <article key={trip.id} className="trip-card">
                <DestinationPhoto
                  destination={getDestinationPhoto(trip)}
                  className="trip-card-photo"
                />
                <div className="trip-card-header">
                  <div>
                    <h3 className="trip-card-title">{trip.title}</h3>
                    <p className="trip-card-destination">{trip.destination}</p>
                  </div>
                  <span className={getStatusClass(trip.status)}>{trip.status || 'PLANNED'}</span>
                </div>

                <div className="trip-card-meta">
                  <span>Dates: {trip.startDate} → {trip.endDate}</span>
                  {trip.durationDays != null && (
                    <span>{trip.durationDays} day{trip.durationDays !== 1 ? 's' : ''}</span>
                  )}
                  <span>
                    {trip.numberOfTravelers} traveller{trip.numberOfTravelers !== 1 ? 's' : ''}
                  </span>
                  {trip.budget != null && (
                    <span>Budget: ₹{Number(trip.budget).toLocaleString('en-IN')}</span>
                  )}
                </div>

                {trip.description && (
                  <p className="trip-card-desc">{trip.description}</p>
                )}

                <div className="trip-card-actions">
                  <Link
                    to={`/trips/${trip.id}`}
                    className="btn btn-sm btn-primary btn-auto"
                    id={`view-trip-${trip.id}`}
                  >
                    View details
                  </Link>
                  {String(currentUser?.id) === String(trip.userId) && (
                    <>
                      <Link
                        id={`edit-trip-${trip.id}`}
                        to={`/trips/${trip.id}/edit`}
                        className="btn btn-sm btn-outline btn-auto"
                      >Edit trip</Link>
                      <button
                        id={`delete-trip-${trip.id}`}
                        className="btn btn-sm btn-danger btn-auto"
                        onClick={() => handleDelete(trip.id)}
                        disabled={deletingId === trip.id}
                      >
                        {deletingId === trip.id ? 'Deleting…' : 'Delete trip'}
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TripList;

import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, MapPin, Trash2, X } from 'lucide-react';
import { Link } from 'react-router';
import Navbar from './Navbar';
import { getSavedPlaces, removeSavedPlace } from '../services/travelGuide.service';

const SavedPlaces = () => {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);

  const loadPlaces = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getSavedPlaces();
      if (!Array.isArray(result)) {
        throw new Error('Saved places returned an invalid response.');
      }
      setPlaces(result);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not load saved places.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlaces();
  }, [loadPlaces]);

  const handleRemove = async (place) => {
    setRemovingId(place.id);
    setError('');
    try {
      await removeSavedPlace(place.id);
      setPlaces((current) => current.filter((saved) => saved.id !== place.id));
      setSelectedPlace((selected) => (selected?.id === place.id ? null : selected));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not remove this saved place.');
    } finally {
      setRemovingId(null);
    }
  };

  useEffect(() => {
    if (!selectedPlace) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setSelectedPlace(null);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [selectedPlace]);

  const mapUrl = (place) => (
    `https://www.openstreetmap.org/?mlat=${place.latitude}&mlon=${place.longitude}`
    + `#map=16/${place.latitude}/${place.longitude}`
  );

  return (
    <div className="page-root">
      <Navbar />
      <main className="page-content">
        <header className="page-header">
          <div>
            <h1 className="page-title">Saved Places</h1>
            <p className="page-subtitle">Places you have saved from OpenStreetMap search.</p>
          </div>
        </header>

        {error && (
          <div>
            <div className="alert alert-error" role="alert">{error}</div>
            {!loading && (
              <button type="button" className="btn btn-outline btn-auto" onClick={loadPlaces}>Retry</button>
            )}
          </div>
        )}
        {loading && <p className="loading-text" role="status">Loading saved places…</p>}
        {!loading && places.length === 0 && !error && (
          <div className="empty-state section-card">
            <p>You have not saved any places yet.</p>
          </div>
        )}
        {!loading && places.length > 0 && (
          <section aria-label="Saved places" className="dest-grid saved-place-grid">
            {places.map((place) => (
              <article className="dest-card" key={place.id}>
                {place.imageUrl && (
                  <img
                    src={place.imageUrl}
                    alt={place.name}
                    loading="lazy"
                    className="saved-place-image"
                  />
                )}
                {!place.imageUrl && (
                  <div className="saved-place-image-fallback" role="img" aria-label={`No photograph available for ${place.name}`}>
                    Photograph unavailable
                  </div>
                )}
                <h2 className="dest-name">{place.name}</h2>
                {place.category && <p className="dest-country">{place.category}</p>}
                <p className="dest-desc">
                  {place.description || 'No description is available from the place source.'}
                </p>
                <div className="dest-actions saved-place-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-auto"
                    onClick={() => setSelectedPlace(place)}
                  >
                    Place details
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-auto"
                    onClick={() => handleRemove(place)}
                    disabled={removingId === place.id}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    {removingId === place.id ? 'Removing…' : 'Remove'}
                  </button>
                  <a
                    className="btn btn-outline btn-auto"
                    href={mapUrl(place)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Navigate to ${place.name} on the map`}
                  >
                    <MapPin size={15} aria-hidden="true" /> Navigate
                  </a>
                </div>
              </article>
            ))}
          </section>
        )}
        {selectedPlace && (
          <div
            className="modal-overlay"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelectedPlace(null);
            }}
          >
            <section
              className="modal saved-place-details"
              role="dialog"
              aria-modal="true"
              aria-labelledby="saved-place-details-title"
            >
              <header className="modal-header">
                <h2 className="modal-title" id="saved-place-details-title">{selectedPlace.name}</h2>
                <button
                  type="button"
                  className="modal-close"
                  aria-label="Close place details"
                  onClick={() => setSelectedPlace(null)}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </header>
              <div className="modal-body">
                {selectedPlace.imageUrl && (
                  <img className="saved-place-details-image" src={selectedPlace.imageUrl} alt={selectedPlace.name} />
                )}
                {selectedPlace.description && <p>{selectedPlace.description}</p>}
                <dl className="saved-place-metadata">
                  {selectedPlace.category && (
                    <>
                      <dt>Category</dt>
                      <dd>{selectedPlace.category}</dd>
                    </>
                  )}
                  <dt>Coordinates</dt>
                  <dd>{selectedPlace.latitude}, {selectedPlace.longitude}</dd>
                  {selectedPlace.createdAt && (
                    <>
                      <dt>Saved</dt>
                      <dd>{new Date(selectedPlace.createdAt).toLocaleDateString('en-IN')}</dd>
                    </>
                  )}
                </dl>
                <div className="saved-place-actions">
                  <Link
                    className="btn btn-primary btn-auto"
                    to={`/places?q=${encodeURIComponent(selectedPlace.name)}`}
                    onClick={() => setSelectedPlace(null)}
                  >
                    Explore places
                  </Link>
                  {selectedPlace.providerUrl && (
                    <a className="btn btn-outline btn-auto" href={selectedPlace.providerUrl} target="_blank" rel="noreferrer">
                      <ExternalLink size={15} aria-hidden="true" /> Source details
                    </a>
                  )}
                  <a className="btn btn-outline btn-auto" href={mapUrl(selectedPlace)} target="_blank" rel="noreferrer">
                    <MapPin size={15} aria-hidden="true" /> Navigate
                  </a>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

export default SavedPlaces;

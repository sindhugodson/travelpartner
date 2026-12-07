import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, Calendar, ExternalLink, Globe, MapPin } from 'lucide-react';
import Navbar from './Navbar';
import WeatherWidget from './WeatherWidget';
import { getDestinationById } from '../services/trip.service';

const DestinationDetail = () => {
  const { id } = useParams();
  const [destination, setDestination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getDestinationById(id)
      .then((result) => {
        if (active) setDestination(result);
      })
      .catch((requestError) => {
        if (active) {
          setDestination(null);
          setError(requestError.response?.data?.message || 'Destination details are unavailable.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const destinationLocation = destination
    ? [destination.name, destination.state, destination.country].filter(Boolean).join(', ')
    : '';
  const attractions = destination?.popularAttractions
    ? destination.popularAttractions.split(',').map((attraction) => attraction.trim()).filter(Boolean)
    : [];

  return (
    <div className="page-root">
      <Navbar />
      <main className="page-content destination-detail-page">
        <Link className="btn btn-outline btn-auto" to="/destinations">
          <ArrowLeft size={16} aria-hidden="true" /> Back to destinations
        </Link>

        {loading && <p className="loading-text" role="status">Loading destination details…</p>}
        {!loading && error && <div className="alert alert-error" role="alert">{error}</div>}
        {!loading && !error && destination && (
          <article className="section-card destination-detail">
            {destination.imageUrl && (
              <figure className="destination-detail-media">
                <img
                  src={destination.imageUrl}
                  alt={`${destination.name}, ${destination.country}`}
                />
                {destination.imageAttribution && destination.imageSourceUrl && (
                  <figcaption className="dest-photo-credit">
                    Photo: <a href={destination.imageSourceUrl} target="_blank" rel="noreferrer">
                      {destination.imageAttribution}
                    </a>
                  </figcaption>
                )}
              </figure>
            )}

            <header className="destination-detail-header">
              <div>
                <h1 className="page-title">{destination.name}</h1>
                <p className="dest-country destination-detail-location">
                  <Globe size={15} aria-hidden="true" />
                  {destination.state ? `${destination.state}, ` : ''}{destination.country}
                </p>
              </div>
              <Link
                className="btn btn-primary btn-auto"
                to={`/places?q=${encodeURIComponent(destinationLocation)}`}
              >
                <MapPin size={16} aria-hidden="true" /> Explore nearby places
              </Link>
            </header>

            {destination.description && <p className="dest-desc destination-detail-description">{destination.description}</p>}

            {destination.bestTimeToVisit && (
              <section className="destination-detail-section">
                <h2><Calendar size={16} aria-hidden="true" /> Best time to visit</h2>
                <p>{destination.bestTimeToVisit}</p>
              </section>
            )}

            {attractions.length > 0 && (
              <section className="destination-detail-section" aria-labelledby="destination-attractions-heading">
                <h2 id="destination-attractions-heading">Popular attractions</h2>
                <ul className="destination-attraction-links">
                  {attractions.map((attraction) => {
                    const query = [attraction, destination.name, destination.state, destination.country]
                      .filter(Boolean)
                      .join(', ');
                    return (
                      <li key={attraction}>
                        <Link to={`/places?q=${encodeURIComponent(query)}`}>
                          <MapPin size={14} aria-hidden="true" />
                          {attraction}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <section className="destination-detail-section">
              <h2>Current weather</h2>
              <WeatherWidget destinationName={destinationLocation} />
            </section>

            {destination.informationSourceUrl && (
              <p className="destination-information-source">
                <a href={destination.informationSourceUrl} target="_blank" rel="noreferrer">
                  Official travel information <ExternalLink size={14} aria-hidden="true" />
                </a>
              </p>
            )}
          </article>
        )}
      </main>
    </div>
  );
};

export default DestinationDetail;

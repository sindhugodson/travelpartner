import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin, Navigation, Search } from 'lucide-react';
import { searchPlaces, getTripRoute } from '../services/travelGuide.service';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const TILE_URL = import.meta.env.VITE_OSM_TILE_URL
  || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ROUTE_COLORS = ['#2563eb', '#dc2626', '#059669', '#9333ea', '#d97706'];
const EMPTY_PLACES = Object.freeze([]);
const EMPTY_ITINERARIES = Object.freeze([]);

function FitMapView({ places, selectedPlace, fallbackPlace, activityMarkers, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (selectedPlace) {
      map.setView([Number(selectedPlace.latitude), Number(selectedPlace.longitude)], Math.max(zoom, 13), {
        animate: true,
      });
    } else if (places.length > 1) {
      const bounds = L.latLngBounds(places.map((place) => [place.latitude, place.longitude]));
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 13, animate: true });
    } else if (places.length === 1) {
      map.setView([places[0].latitude, places[0].longitude], 13, { animate: true });
    } else if (fallbackPlace) {
      map.setView([Number(fallbackPlace.latitude), Number(fallbackPlace.longitude)], zoom, { animate: true });
    } else if (activityMarkers.length > 0) {
      map.setView([activityMarkers[0].latitude, activityMarkers[0].longitude], 13, { animate: true });
    }
  }, [activityMarkers, fallbackPlace, map, places, selectedPlace, zoom]);
  return null;
}

function numberIcon(number) {
  return L.divIcon({
    className: 'trip-number-marker',
    html: `<span>${number}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

const TripMap = ({
  destination = '',
  destinationName,
  tripId,
  itineraries = EMPTY_ITINERARIES,
  places = EMPTY_PLACES,
  selectedPlace = null,
  onPlaceSelect,
  showSearch = true,
  showEmptyMessage = true,
}) => {
  const destinationQuery = destinationName || destination;
  const [resolvedPlace, setResolvedPlace] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routes, setRoutes] = useState([]);
  const [error, setError] = useState('');
  const [routeError, setRouteError] = useState('');
  const [zoom, setZoom] = useState(2);

  const locatePlace = useCallback(async (query, targetZoom = 12) => {
    const text = query?.trim();
    if (!text) {
      setResolvedPlace(null);
      setError('');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const results = await searchPlaces({ q: text });
      if (!Array.isArray(results) || results.length === 0) {
        setResolvedPlace(null);
        setError(`No map location found for "${text}".`);
        return;
      }
      setResolvedPlace(results[0]);
      setZoom(targetZoom);
    } catch (requestError) {
      setResolvedPlace(null);
      setError(requestError.response?.data?.message || 'Map location search is unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedPlace) {
      setResolvedPlace(selectedPlace);
      setZoom(13);
      setError('');
      return;
    }
    locatePlace(destinationQuery);
  }, [destinationQuery, locatePlace, selectedPlace]);

  useEffect(() => {
    if (!tripId) {
      setRoutes((current) => (current.length === 0 ? current : []));
      return undefined;
    }
    let active = true;
    setRouteLoading(true);
    setRouteError('');
    getTripRoute(tripId)
      .then((response) => {
        if (active) setRoutes(Array.isArray(response?.days) ? response.days : []);
      })
      .catch((requestError) => {
        if (active) {
          setRoutes([]);
          setRouteError(requestError.response?.data?.message || 'Road routes are unavailable.');
        }
      })
      .finally(() => {
        if (active) setRouteLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tripId, itineraries]);

  const activityMarkers = useMemo(() => itineraries.flatMap((day) => {
    const activities = [...(day.activities || [])]
      .sort((left, right) => (left.sequenceNumber ?? Number.MAX_SAFE_INTEGER)
        - (right.sequenceNumber ?? Number.MAX_SAFE_INTEGER));
    return activities.flatMap((activity, index) => {
      if (activity.latitude == null || activity.longitude == null
          || !Number.isFinite(Number(activity.latitude)) || !Number.isFinite(Number(activity.longitude))) {
        return [];
      }
      return [{
        key: `${day.id || day.dayNumber}-${activity.id || index}`,
        number: activity.sequenceNumber || index + 1,
        title: activity.name || activity.activityName || `Day ${day.dayNumber} stop`,
        dayNumber: day.dayNumber,
        latitude: Number(activity.latitude),
        longitude: Number(activity.longitude),
        description: activity.description || activity.location || '',
        cost: activity.cost,
        duration: activity.visitDurationMinutes,
      }];
    });
  }), [itineraries]);

  const mapPlaces = useMemo(() => places
    .filter((place) => place.latitude != null && place.longitude != null
      && Number.isFinite(Number(place.latitude)) && Number.isFinite(Number(place.longitude)))
    .map((place) => ({
      ...place,
      latitude: Number(place.latitude),
      longitude: Number(place.longitude),
    })), [places]);
  const activePlace = selectedPlace || resolvedPlace || mapPlaces[0] || null;
  const mapCenter = activePlace
    ? [Number(activePlace.latitude), Number(activePlace.longitude)]
    : activityMarkers.length > 0
      ? [activityMarkers[0].latitude, activityMarkers[0].longitude]
      : [0, 0];
  const mapZoom = selectedPlace ? 14 : mapPlaces.length > 0 ? 12 : activePlace ? zoom : activityMarkers.length > 0 ? 13 : 2;

  const submitSearch = async (event) => {
    event.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;
    setSearching(true);
    await locatePlace(query, 13);
    setSearchQuery('');
    setSearching(false);
  };

  return (
    <div className="section-card" style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border)' }}>
      <div style={{
        padding: '1rem 1.25rem',
        background: 'linear-gradient(135deg, var(--bg-card) 0%, var(--bg-elevated) 100%)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <MapPin size={20} aria-hidden="true" />
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Interactive Trip Map</h2>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              {activePlace?.name || 'Browse by place name'} · {activityMarkers.length} itinerary stops
            </div>
          </div>
        </div>
        {showSearch && (
          <form onSubmit={submitSearch} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <label className="sr-only" htmlFor="trip-map-search">Search for a place on the map</label>
            <div style={{ position: 'relative' }}>
              <Search size={14} aria-hidden="true" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                id="trip-map-search"
                type="search"
                placeholder="Find a place"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="form-input"
                style={{ padding: '0.4rem 0.6rem 0.4rem 2rem', fontSize: '0.8rem', width: '180px', height: '34px' }}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-auto" disabled={searching || !searchQuery.trim()}>
              {searching ? 'Searching…' : 'Find'}
            </button>
            {destinationQuery && (
              <button type="button" className="btn btn-outline btn-auto" onClick={() => locatePlace(destinationQuery)}>
                <Navigation size={14} aria-hidden="true" /> Reset
              </button>
            )}
          </form>
        )}
      </div>

      {(error || routeError) && (
        <div className="alert alert-error" role="alert" style={{ margin: '1rem' }}>
          {error || routeError}
        </div>
      )}
      {routeLoading && <p className="text-muted" role="status" style={{ margin: '0 1rem 1rem' }}>Loading road routes…</p>}
      {routes.filter((day) => day.roadDistanceKm != null).map((day) => (
        <p key={day.dayNumber} className="text-muted" style={{ margin: '0 1rem 0.5rem' }}>
          Day {day.dayNumber}: {Number(day.roadDistanceKm).toLocaleString()} km by road
          {day.estimatedTravelMinutes != null && ` · ${Number(day.estimatedTravelMinutes).toLocaleString()} min estimated`}
        </p>
      ))}

      <div style={{ height: '420px', width: '100%', position: 'relative' }}>
        {loading && (
          <div className="map-loading-overlay" role="status">Finding map coordinates…</div>
        )}
        <MapContainer center={mapCenter} zoom={mapZoom} scrollWheelZoom style={{ height: '100%', width: '100%', zIndex: 1 }}>
          <FitMapView
            places={mapPlaces}
            selectedPlace={selectedPlace}
            fallbackPlace={activePlace}
            activityMarkers={activityMarkers}
            zoom={mapZoom}
          />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url={TILE_URL}
          />
          {mapPlaces.length > 0 ? mapPlaces.map((place) => {
            const selected = selectedPlace?.providerPlaceId === place.providerPlaceId;
            return (
              <CircleMarker
                key={place.providerPlaceId}
                center={[place.latitude, place.longitude]}
                radius={selected ? 10 : 7}
                pathOptions={{
                  color: selected ? '#ffffff' : '#135b4c',
                  weight: selected ? 3 : 2,
                  fillColor: selected ? '#dc6a3d' : '#23a88a',
                  fillOpacity: 0.95,
                }}
                eventHandlers={{ click: () => onPlaceSelect?.(place) }}
              >
                <Popup>
                  <strong>{place.name}</strong>
                  {place.category && <p>{place.category}</p>}
                  {place.address && <p>{place.address}</p>}
                  <p>Coordinates: {place.latitude.toFixed(5)}, {place.longitude.toFixed(5)}</p>
                  {place.sourceUrl && <a href={place.sourceUrl} target="_blank" rel="noreferrer">OpenStreetMap</a>}
                </Popup>
              </CircleMarker>
            );
          }) : activePlace && (
            <Marker
              key={activePlace.providerPlaceId || activePlace.name}
              position={[Number(activePlace.latitude), Number(activePlace.longitude)]}
            >
              <Popup>
                <strong>{activePlace.name}</strong>
                {activePlace.address && <p>{activePlace.address}</p>}
                <p>Coordinates: {Number(activePlace.latitude).toFixed(5)}, {Number(activePlace.longitude).toFixed(5)}</p>
                {activePlace.sourceUrl && <a href={activePlace.sourceUrl} target="_blank" rel="noreferrer">OpenStreetMap</a>}
              </Popup>
            </Marker>
          )}
          {activityMarkers.map((marker) => (
            <Marker
              key={marker.key}
              position={[marker.latitude, marker.longitude]}
              icon={numberIcon(marker.number)}
            >
              <Popup>
                <strong>Day {marker.dayNumber}, stop {marker.number}: {marker.title}</strong>
                {marker.description && <p>{marker.description}</p>}
                {marker.duration != null && <p>Suggested duration: {marker.duration} minutes</p>}
                {marker.cost != null && <p>Estimated cost: ₹{Number(marker.cost).toLocaleString('en-IN')}</p>}
                <a
                  href={`https://www.openstreetmap.org/?mlat=${marker.latitude}&mlon=${marker.longitude}#map=16/${marker.latitude}/${marker.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={12} aria-hidden="true" /> Open map
                </a>
              </Popup>
            </Marker>
          ))}
          {routes.map((day, index) => {
            const positions = (day.routeCoordinates || [])
              .map((point) => [Number(point.latitude), Number(point.longitude)]);
            return positions.length > 1 ? (
              <Polyline
                key={day.dayNumber}
                positions={positions}
                pathOptions={{ color: ROUTE_COLORS[index % ROUTE_COLORS.length], weight: 5, opacity: 0.75 }}
              />
            ) : null;
          })}
        </MapContainer>
      </div>
      {showEmptyMessage && activityMarkers.length === 0 && mapPlaces.length === 0 && (
        <p className="text-muted" style={{ padding: '0.75rem 1rem', margin: 0 }}>
          Add coordinates to itinerary activities to show numbered stops and road routes.
        </p>
      )}
    </div>
  );
};

export default TripMap;

import React, { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';

const DestinationPhoto = ({ destination, className = '', loading = 'lazy' }) => {
  const imageUrl = destination?.imageUrl;
  const [unavailable, setUnavailable] = useState(!imageUrl);

  useEffect(() => {
    setUnavailable(!imageUrl);
  }, [imageUrl]);

  if (unavailable) {
    return (
      <div
        className={`destination-photo-fallback ${className}`.trim()}
        role="img"
        aria-label={`${destination?.name || 'Destination'} photo unavailable`}
      >
        <MapPin size={24} aria-hidden="true" />
        <span>Photo unavailable</span>
      </div>
    );
  }

  return (
    <img
      className={className}
      src={imageUrl}
      alt={`${destination.name}, ${destination.country}`}
      loading={loading}
      onError={() => setUnavailable(true)}
    />
  );
};

export default DestinationPhoto;

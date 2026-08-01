import { useState, useCallback } from 'react';

/**
 * useLocation Hook
 * 
 * Gets user's GPS location for attendance tracking
 * Falls back to IP-based location if GPS unavailable
 * Usage: const { location, error, getLocation } = useLocation()
 */

export const useLocation = () => {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const getLocation = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      if (!navigator.geolocation) {
        throw new Error('Geolocation not supported on this device');
      }

      // Request GPS location
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;

          // Reverse geocode to get address (optional, can use free API)
          // For now, just use coordinates
          const locationData = {
            latitude,
            longitude,
            address: `Lat: ${latitude.toFixed(4)}, Long: ${longitude.toFixed(4)}`,
            timestamp: new Date(),
          };

          setLocation(locationData);
          setLoading(false);
          return locationData;
        },
        (err) => {
          console.warn('GPS failed, using fallback', err);
          // Fallback: Try to get location from IP (optional service)
          getLocationFromIP();
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }, []);

  const getLocationFromIP = useCallback(async () => {
    try {
      // Using free IP geolocation service
      const response = await fetch('https://ipapi.co/json/');
      const data = await response.json();

      const locationData = {
        latitude: data.latitude,
        longitude: data.longitude,
        address: `${data.city}, ${data.region}, ${data.country_name}`,
        isIPBased: true,
        timestamp: new Date(),
      };

      setLocation(locationData);
      setLoading(false);
      return locationData;
    } catch (err) {
      // Final fallback: just record attempt
      setError('Unable to get location (GPS and IP both failed)');
      setLocation({
        latitude: null,
        longitude: null,
        address: 'Location not available',
        timestamp: new Date(),
      });
      setLoading(false);
    }
  }, []);

  // Manual location entry (if needed)
  const setManualLocation = (address) => {
    setLocation({
      latitude: null,
      longitude: null,
      address,
      isManual: true,
      timestamp: new Date(),
    });
  };

  return {
    location,
    error,
    loading,
    getLocation,
    setManualLocation,
  };
};

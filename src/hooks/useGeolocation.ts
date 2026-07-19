import { useState, useEffect, useCallback } from 'react';
import { Location, ZAMBIA_DISTRICTS, getLocation } from '../types';

export interface GeolocationState {
  latitude: number | null;
  longitude: number | null;
  error: string | null;
  loading: boolean;
}

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    latitude: null,
    longitude: null,
    error: null,
    loading: false,
  });

  const capture = useCallback(() => {
    if (!navigator.geolocation) {
      setState((prev) => ({
        ...prev,
        error: 'Geolocation is not supported by your browser',
        loading: false,
      }));
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null }));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setState({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          error: null,
          loading: false,
        });
      },
      (err) => {
        let errorMsg = 'Failed to acquire location';
        if (err.code === 1) {
          errorMsg = 'Permission denied. Please search or input manually.';
        } else if (err.code === 2) {
          errorMsg = 'Position unavailable.';
        } else if (err.code === 3) {
          errorMsg = 'Request timed out.';
        }
        setState({
          latitude: null,
          longitude: null,
          error: errorMsg,
          loading: false,
        });
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  }, []);

  const getDistrictFallback = (districtName: string): Location | null => {
    const matched = getLocation(districtName);
    return matched || null;
  };

  return {
    ...state,
    capture,
    getDistrictFallback,
  };
}

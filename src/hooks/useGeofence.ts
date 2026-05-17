import {useEffect, useState, useRef} from 'react';
import BackgroundGeolocation from 'react-native-background-geolocation';
import {useAuth} from './useAuth';
import {loadGeofences, processGeofenceEvent} from '../services/geofence.service';
import {requestLocationPermissions} from '../utils/permissions';
import {GEOLOCATION_CONFIG} from '../config/geolocation';

export function useGeofence() {
  const {user, userDoc} = useAuth();
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const subscriptionRef = useRef<any>(null);

  useEffect(() => {
    if (!user || !userDoc) {
      return;
    }

    let mounted = true;

    async function init() {
      try {
        const hasPermission = await requestLocationPermissions();
        if (!hasPermission) {
          setError('Location permission is required for attendance tracking.');
          return;
        }

        // Listen for geofence events
        subscriptionRef.current = BackgroundGeolocation.onGeofence(event => {
          if (!user) return;
          processGeofenceEvent(
            {
              identifier: event.identifier,
              action: event.action as 'ENTER' | 'EXIT' | 'DWELL',
              location: {
                coords: {
                  latitude: event.location.coords.latitude,
                  longitude: event.location.coords.longitude,
                  accuracy: event.location.coords.accuracy,
                },
                timestamp: event.location.timestamp,
              },
            },
            user.uid,
            userDoc?.teamId ?? null,
          ).catch(err =>
            console.error('[GeoTrack] Geofence event error:', err),
          );
        });

        // Configure BackgroundGeolocation — ready() returns current state
        const state = await BackgroundGeolocation.ready(GEOLOCATION_CONFIG);

        // Load geofences from Firestore and register them
        const geofences = await loadGeofences();
        if (!mounted) return;

        if (geofences.length > 0) {
          await BackgroundGeolocation.removeGeofences();
          await BackgroundGeolocation.addGeofences(geofences);
          console.log(`[GeoTrack] ${geofences.length} geofences registered`);
        }

        // Only call start() if not already running
        if (!state.enabled) {
          await BackgroundGeolocation.start();
          console.log('[GeoTrack] BackgroundGeolocation started');
        } else {
          console.log('[GeoTrack] BackgroundGeolocation already running');
        }

        if (mounted) {
          setIsMonitoring(true);
        }
      } catch (err) {
        if (mounted) {
          setError('Failed to initialize geofencing.');
          console.error('[GeoTrack] Geofence init error:', err);
        }
      }
    }

    init();

    return () => {
      mounted = false;
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
      BackgroundGeolocation.stop();
      BackgroundGeolocation.removeGeofences();
    };
  }, [user?.uid, userDoc?.role]);

  return {isMonitoring, error};
}

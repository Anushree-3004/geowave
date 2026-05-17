import BackgroundGeolocation from 'react-native-background-geolocation';

export const GEOLOCATION_CONFIG = {
  desiredAccuracy: BackgroundGeolocation.DESIRED_ACCURACY_HIGH,
  distanceFilter: 10,
  stopOnTerminate: false,
  startOnBoot: true,
  enableHeadless: true,
  geofenceProximityRadius: 99999999,
  geofenceInitialTriggerEntry: true,
  foregroundService: true,
  notification: {
    title: 'GeoWave',
    text: 'Monitoring attendance locations',
  },
};

// Dwell time thresholds
export const DWELL_CONFIG = {
  ignoreThresholdMinutes: 2,
  partialThresholdMinutes: 30,
  loiteringDelayMs: 120000, // 2 minutes in ms
  maxDwellHours: 12,
};

// Geofence debounce to handle GPS jitter
export const EXIT_DEBOUNCE_MS = 15000; // 15 seconds
export const MIN_GEOFENCE_RADIUS = 100; // meters

import {firestore} from '../config/firebase';
import {DWELL_CONFIG, EXIT_DEBOUNCE_MS} from '../config/geolocation';
import {handleCheckIn, handleCheckOut, handleDwellUpdate} from './attendance.service';
import {storage, getActiveSessionKey} from '../storage/mmkv';
import type {LocationDoc, GeofenceEvent} from '../types';

// Track pending EXIT events for debounce
const pendingExits: Map<string, NodeJS.Timeout> = new Map();

// NOTE: ENTER deduplication is enforced at the Firestore layer via a
// deterministic open-record doc ID + transaction (see firestore.service.ts
// createOpenAttendanceRecord). This is process-safe — in-memory locks here
// would only dedupe within a single JS context and miss duplicates fired
// concurrently from the foreground listener and the headless task.

/**
 * Fetch all active locations and return geofence configurations.
 * These are passed to BackgroundGeolocation.addGeofences().
 */
export async function loadGeofences(): Promise<
  Array<{
    identifier: string;
    latitude: number;
    longitude: number;
    radius: number;
    notifyOnEntry: boolean;
    notifyOnExit: boolean;
    notifyOnDwell: boolean;
    loiteringDelay: number;
    extras: Record<string, string>;
  }>
> {
  const snapshot = await firestore
    .collection('locations')
    .where('isActive', '==', true)
    .get();

  return snapshot.docs.map(doc => {
    const location = doc.data() as LocationDoc;
    return {
      identifier: location.locationId,
      latitude: location.lat,
      longitude: location.lng,
      radius: Math.max(location.radius, 100), // Enforce minimum 100m
      notifyOnEntry: true,
      notifyOnExit: true,
      notifyOnDwell: true,
      loiteringDelay: DWELL_CONFIG.loiteringDelayMs,
      extras: {locationName: location.name},
    };
  });
}

/**
 * Process a geofence event. Called from both foreground and headless task.
 */
export async function processGeofenceEvent(
  event: GeofenceEvent,
  userId: string,
  teamId: string | null,
): Promise<void> {
  const {identifier: locationId, action} = event;

  switch (action) {
    case 'ENTER':
      handleEnter(userId, locationId, teamId);
      break;
    case 'DWELL':
      handleDwell(userId, locationId);
      break;
    case 'EXIT':
      handleExit(userId, locationId);
      break;
  }
}

function handleEnter(
  userId: string,
  locationId: string,
  teamId: string | null,
): void {
  // Cancel any pending exit debounce for this location (GPS jitter)
  const pendingExit = pendingExits.get(locationId);
  if (pendingExit) {
    clearTimeout(pendingExit);
    pendingExits.delete(locationId);
    console.log('[GeoTrack] ENTER cancelled pending EXIT for:', locationId);
  }

  console.log('[GeoTrack] ENTER event — userId:', userId, 'locationId:', locationId);
  handleCheckIn(userId, locationId, teamId)
    .then(id => {
      console.log('[GeoTrack] Check-in recorded:', id);
    })
    .catch(err => {
      console.error('[GeoTrack] Check-in failed:', err);
      queueOfflineCheckIn(userId, locationId, teamId);
    });
}

function handleDwell(userId: string, locationId: string): void {
  console.log('[GeoTrack] DWELL event — userId:', userId, 'locationId:', locationId);
  handleDwellUpdate(userId, locationId).catch(err => {
    console.error('[GeoTrack] Dwell update failed:', err);
  });
}

function handleExit(userId: string, locationId: string): void {
  console.log('[GeoTrack] EXIT event — userId:', userId, 'locationId:', locationId);
  // Debounce EXIT to handle GPS jitter
  const timeout = setTimeout(() => {
    pendingExits.delete(locationId);
    console.log('[GeoTrack] Check-out executing for:', locationId);
    handleCheckOut(userId, locationId).catch(err => {
      console.error('[GeoTrack] Check-out failed:', err);
      queueOfflineCheckOut(userId, locationId);
    });
  }, EXIT_DEBOUNCE_MS);

  pendingExits.set(locationId, timeout);
}

function queueOfflineCheckIn(
  userId: string,
  locationId: string,
  teamId: string | null,
): void {
  // Store entry timestamp locally — sync service will handle Firestore write
  storage.set(getActiveSessionKey(locationId), Date.now().toString());
  const queue = JSON.parse(storage.getString('offline_queue') ?? '[]');
  queue.push({
    id: `${userId}_${locationId}_${Date.now()}`,
    operation: 'create',
    collection: 'attendance',
    documentId: '',
    data: {
      userId,
      locationId,
      teamId,
      checkInTime: Date.now(),
      checkOutTime: null,
      durationMinutes: null,
      status: 'tracking',
      source: 'geofence',
      synced: false,
    },
    timestamp: Date.now(),
    retryCount: 0,
  });
  storage.set('offline_queue', JSON.stringify(queue));
}

function queueOfflineCheckOut(userId: string, locationId: string): void {
  const entryTimestamp = storage.getString(getActiveSessionKey(locationId));
  const checkInTime = entryTimestamp ? parseInt(entryTimestamp, 10) : Date.now();
  const checkOutTime = Date.now();
  const durationMinutes = (checkOutTime - checkInTime) / (1000 * 60);

  const queue = JSON.parse(storage.getString('offline_queue') ?? '[]');
  queue.push({
    id: `${userId}_${locationId}_${Date.now()}_out`,
    operation: 'update',
    collection: 'attendance',
    documentId: '', // Will need to find the open record on sync
    data: {
      userId,
      locationId,
      checkOutTime,
      durationMinutes,
      status:
        durationMinutes < 2 ? 'ignored' : durationMinutes < 30 ? 'partial' : 'present',
      synced: false,
    },
    timestamp: Date.now(),
    retryCount: 0,
  });
  storage.set('offline_queue', JSON.stringify(queue));
  storage.delete(getActiveSessionKey(locationId));
}

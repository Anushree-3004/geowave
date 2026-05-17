import AsyncStorage from '@react-native-async-storage/async-storage';

// In-memory cache with AsyncStorage persistence.
// Provides synchronous reads (from cache) with async persistence.
const cache: Map<string, string> = new Map();
let initialized = false;

// Load all persisted keys into memory on startup
export async function initStorage(): Promise<void> {
  if (initialized) return;
  try {
    const keys = await AsyncStorage.getAllKeys();
    if (keys.length > 0) {
      const pairs = await AsyncStorage.multiGet(keys);
      for (const [key, value] of pairs) {
        if (value != null) {
          cache.set(key, value);
        }
      }
    }
  } catch (err) {
    console.error('[GeoTrack] Storage init error:', err);
  }
  initialized = true;
}

export const storage = {
  set(key: string, value: string): void {
    cache.set(key, value);
    AsyncStorage.setItem(key, value).catch(err =>
      console.error('[GeoTrack] Storage write error:', err),
    );
  },

  getString(key: string): string | undefined {
    return cache.get(key);
  },

  delete(key: string): void {
    cache.delete(key);
    AsyncStorage.removeItem(key).catch(err =>
      console.error('[GeoTrack] Storage delete error:', err),
    );
  },
};

// Keys
export const OFFLINE_QUEUE_KEY = 'offline_queue';
export const ACTIVE_SESSION_PREFIX = 'active_session:';

export function getActiveSessionKey(locationId: string): string {
  return `${ACTIVE_SESSION_PREFIX}${locationId}`;
}

import {loadGeofences, processGeofenceEvent} from '../../src/services/geofence.service';

// Mock Firebase
const mockGet = jest.fn();
const mockWhere = jest.fn();
jest.mock('../../src/config/firebase', () => ({
  firestore: {
    collection: () => ({where: mockWhere}),
  },
}));

jest.mock('@react-native-firebase/firestore', () => ({
  __esModule: true,
  default: {
    FieldValue: {
      serverTimestamp: () => 'SERVER_TIMESTAMP',
    },
  },
}));

// Mock attendance service
const mockHandleCheckIn = jest.fn();
const mockHandleCheckOut = jest.fn();
const mockHandleDwellUpdate = jest.fn();
jest.mock('../../src/services/attendance.service', () => ({
  handleCheckIn: (...args: any[]) => mockHandleCheckIn(...args),
  handleCheckOut: (...args: any[]) => mockHandleCheckOut(...args),
  handleDwellUpdate: (...args: any[]) => mockHandleDwellUpdate(...args),
}));

// Mock MMKV
jest.mock('../../src/storage/mmkv', () => ({
  storage: {
    set: jest.fn(),
    delete: jest.fn(),
    getString: jest.fn(),
  },
  getActiveSessionKey: (id: string) => `active_session_${id}`,
}));

// Mock geolocation config
jest.mock('../../src/config/geolocation', () => ({
  DWELL_CONFIG: {
    ignoreThresholdMinutes: 2,
    partialThresholdMinutes: 30,
    loiteringDelayMs: 120000,
    maxDwellHours: 12,
  },
  EXIT_DEBOUNCE_MS: 100, // Short debounce for testing
}));

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  mockWhere.mockReturnValue({where: mockWhere, get: mockGet});
});

afterEach(() => {
  jest.useRealTimers();
});

describe('loadGeofences', () => {
  it('returns formatted geofence configs from active locations', async () => {
    mockGet.mockResolvedValueOnce({
      docs: [
        {
          data: () => ({
            locationId: 'loc1',
            name: 'Office',
            lat: 12.97,
            lng: 77.59,
            radius: 200,
          }),
        },
        {
          data: () => ({
            locationId: 'loc2',
            name: 'Warehouse',
            lat: 13.0,
            lng: 77.6,
            radius: 50, // below minimum
          }),
        },
      ],
    });

    const result = await loadGeofences();

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual(
      expect.objectContaining({
        identifier: 'loc1',
        latitude: 12.97,
        longitude: 77.59,
        radius: 200,
        notifyOnEntry: true,
        notifyOnExit: true,
        notifyOnDwell: true,
      }),
    );
    // Should enforce minimum radius of 100m
    expect(result[1].radius).toBe(100);
  });

  it('returns empty array when no active locations', async () => {
    mockGet.mockResolvedValueOnce({docs: []});

    const result = await loadGeofences();

    expect(result).toHaveLength(0);
  });
});

describe('processGeofenceEvent', () => {
  const baseEvent = {
    location: {
      coords: {latitude: 12.97, longitude: 77.59, accuracy: 10},
      timestamp: '2026-01-01T09:00:00Z',
    },
  };

  it('calls handleCheckIn on ENTER event', async () => {
    mockHandleCheckIn.mockResolvedValueOnce('att-123');

    await processGeofenceEvent(
      {...baseEvent, identifier: 'loc1', action: 'ENTER'},
      'user1',
      'team1',
    );

    expect(mockHandleCheckIn).toHaveBeenCalledWith('user1', 'loc1', 'team1');
  });

  it('calls handleDwellUpdate on DWELL event', async () => {
    mockHandleDwellUpdate.mockResolvedValueOnce(undefined);

    await processGeofenceEvent(
      {...baseEvent, identifier: 'loc1', action: 'DWELL'},
      'user1',
      'team1',
    );

    expect(mockHandleDwellUpdate).toHaveBeenCalledWith('user1', 'loc1');
  });

  it('debounces EXIT event before calling handleCheckOut', async () => {
    mockHandleCheckOut.mockResolvedValueOnce({status: 'present', durationMinutes: 45});

    await processGeofenceEvent(
      {...baseEvent, identifier: 'loc1', action: 'EXIT'},
      'user1',
      'team1',
    );

    // Should not call immediately due to debounce
    expect(mockHandleCheckOut).not.toHaveBeenCalled();

    // Fast-forward past debounce timer
    jest.advanceTimersByTime(150);

    expect(mockHandleCheckOut).toHaveBeenCalledWith('user1', 'loc1');
  });

  it('cancels EXIT debounce if ENTER happens quickly (GPS jitter)', async () => {
    mockHandleCheckIn.mockResolvedValueOnce('att-123');

    // EXIT event
    await processGeofenceEvent(
      {...baseEvent, identifier: 'loc1', action: 'EXIT'},
      'user1',
      'team1',
    );

    // Quick re-ENTER (GPS jitter)
    await processGeofenceEvent(
      {...baseEvent, identifier: 'loc1', action: 'ENTER'},
      'user1',
      'team1',
    );

    // The ENTER after a pending EXIT should cancel the exit and not trigger checkIn
    jest.advanceTimersByTime(150);

    expect(mockHandleCheckOut).not.toHaveBeenCalled();
    expect(mockHandleCheckIn).not.toHaveBeenCalled(); // Cancelled as jitter
  });
});

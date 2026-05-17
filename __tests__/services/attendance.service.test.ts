import {handleCheckIn, handleCheckOut, handleDwellUpdate} from '../../src/services/attendance.service';

// Mock Firebase Firestore
const mockGet = jest.fn();
const mockAdd = jest.fn();
const mockUpdate = jest.fn();
const mockWhere = jest.fn();
const mockLimit = jest.fn();
const mockDoc = jest.fn();
const mockCollection = jest.fn();

jest.mock('../../src/config/firebase', () => ({
  firestore: {
    collection: (...args: any[]) => mockCollection(...args),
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

// Mock MMKV storage
const mockStorageSet = jest.fn();
const mockStorageDelete = jest.fn();
jest.mock('../../src/storage/mmkv', () => ({
  storage: {
    set: (...args: any[]) => mockStorageSet(...args),
    delete: (...args: any[]) => mockStorageDelete(...args),
    getString: jest.fn(),
  },
  getActiveSessionKey: (locationId: string) => `active_session_${locationId}`,
}));

function setupFirestoreMocks() {
  mockCollection.mockReturnValue({doc: mockDoc, where: mockWhere, add: mockAdd});
  mockDoc.mockReturnValue({update: mockUpdate, get: mockGet});
  mockWhere.mockReturnValue({where: mockWhere, limit: mockLimit});
  mockLimit.mockReturnValue({get: mockGet});
}

beforeEach(() => {
  jest.clearAllMocks();
  setupFirestoreMocks();
});

describe('handleCheckIn', () => {
  it('creates a new attendance record when no open record exists', async () => {
    // No existing open record
    mockGet.mockResolvedValueOnce({empty: true});
    // Add returns a ref
    const mockRef = {id: 'new-attendance-123', update: jest.fn()};
    mockAdd.mockResolvedValueOnce(mockRef);

    const result = await handleCheckIn('user1', 'loc1', 'team1');

    expect(result).toBe('new-attendance-123');
    expect(mockAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user1',
        locationId: 'loc1',
        teamId: 'team1',
        status: 'tracking',
        source: 'geofence',
        synced: true,
      }),
    );
    expect(mockStorageSet).toHaveBeenCalledWith(
      'active_session_loc1',
      expect.any(String),
    );
  });

  it('returns existing record ID if already checked in', async () => {
    mockGet.mockResolvedValueOnce({
      empty: false,
      docs: [{data: () => ({attendanceId: 'existing-123'})}],
    });

    const result = await handleCheckIn('user1', 'loc1', 'team1');

    expect(result).toBe('existing-123');
    expect(mockAdd).not.toHaveBeenCalled();
  });
});

describe('handleCheckOut', () => {
  it('updates record with checkout time and calculated status', async () => {
    const checkInTime = new Date(Date.now() - 45 * 60 * 1000); // 45 min ago
    mockGet.mockResolvedValueOnce({
      empty: false,
      docs: [
        {
          data: () => ({
            attendanceId: 'att-123',
            checkInTime: {toDate: () => checkInTime},
            status: 'tracking',
          }),
        },
      ],
    });
    mockUpdate.mockResolvedValueOnce(undefined);

    const result = await handleCheckOut('user1', 'loc1');

    expect(result).not.toBeNull();
    expect(result!.status).toBe('present'); // 45 min >= 30 min threshold
    expect(result!.durationMinutes).toBeCloseTo(45, 0);
    expect(mockStorageDelete).toHaveBeenCalledWith('active_session_loc1');
  });

  it('returns null if no open record found', async () => {
    mockGet.mockResolvedValueOnce({empty: true});

    const result = await handleCheckOut('user1', 'loc1');

    expect(result).toBeNull();
  });

  it('marks short visits as partial', async () => {
    const checkInTime = new Date(Date.now() - 15 * 60 * 1000); // 15 min ago
    mockGet.mockResolvedValueOnce({
      empty: false,
      docs: [
        {
          data: () => ({
            attendanceId: 'att-456',
            checkInTime: {toDate: () => checkInTime},
            status: 'tracking',
          }),
        },
      ],
    });
    mockUpdate.mockResolvedValueOnce(undefined);

    const result = await handleCheckOut('user1', 'loc1');

    expect(result!.status).toBe('partial'); // 15 min: between 2 and 30
  });
});

describe('handleDwellUpdate', () => {
  it('updates tracking record to partial', async () => {
    mockGet.mockResolvedValueOnce({
      empty: false,
      docs: [
        {
          data: () => ({
            attendanceId: 'att-789',
            status: 'tracking',
          }),
        },
      ],
    });
    mockUpdate.mockResolvedValueOnce(undefined);

    await handleDwellUpdate('user1', 'loc1');

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({status: 'partial'}),
    );
  });

  it('does not update if status is not tracking', async () => {
    mockGet.mockResolvedValueOnce({
      empty: false,
      docs: [
        {
          data: () => ({
            attendanceId: 'att-789',
            status: 'partial',
          }),
        },
      ],
    });

    await handleDwellUpdate('user1', 'loc1');

    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('does nothing if no open record exists', async () => {
    mockGet.mockResolvedValueOnce({empty: true});

    await handleDwellUpdate('user1', 'loc1');

    expect(mockUpdate).not.toHaveBeenCalled();
  });
});

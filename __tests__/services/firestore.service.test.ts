// Tests for firestore service CRUD operations

const mockGet = jest.fn();
const mockAdd = jest.fn();
const mockUpdate = jest.fn();
const mockDelete = jest.fn();
const mockDoc = jest.fn();
const mockCollection = jest.fn();
const mockWhere = jest.fn();
const mockOrderBy = jest.fn();
const mockLimit = jest.fn();
const mockOnSnapshot = jest.fn();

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

import {
  getUser,
  getAllUsers,
  updateUser,
  deleteUser,
  getAllLocations,
  createLocation,
  updateLocation,
  deleteLocation,
  createTeam,
  getAllTeams,
  deleteTeam,
  findOpenAttendance,
} from '../../src/services/firestore.service';

function setupMocks() {
  mockCollection.mockReturnValue({
    doc: mockDoc,
    where: mockWhere,
    add: mockAdd,
    get: mockGet,
    orderBy: mockOrderBy,
  });
  mockDoc.mockReturnValue({
    get: mockGet,
    update: mockUpdate,
    delete: mockDelete,
  });
  mockWhere.mockReturnValue({where: mockWhere, get: mockGet, limit: mockLimit, orderBy: mockOrderBy});
  mockOrderBy.mockReturnValue({limit: mockLimit, get: mockGet, onSnapshot: mockOnSnapshot});
  mockLimit.mockReturnValue({get: mockGet});
}

beforeEach(() => {
  jest.clearAllMocks();
  setupMocks();
});

describe('Users', () => {
  it('getUser returns user data when exists', async () => {
    mockGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({uid: 'u1', name: 'John', email: 'j@test.com', role: 'user'}),
    });

    const user = await getUser('u1');
    expect(user).toEqual(expect.objectContaining({uid: 'u1', name: 'John'}));
    expect(mockCollection).toHaveBeenCalledWith('users');
  });

  it('getUser returns null when not exists', async () => {
    mockGet.mockResolvedValueOnce({exists: false});
    const user = await getUser('nonexistent');
    expect(user).toBeNull();
  });

  it('getAllUsers returns list of users', async () => {
    mockGet.mockResolvedValueOnce({
      docs: [
        {data: () => ({uid: 'u1', name: 'John'})},
        {data: () => ({uid: 'u2', name: 'Jane'})},
      ],
    });

    const users = await getAllUsers();
    expect(users).toHaveLength(2);
    expect(users[0].name).toBe('John');
  });

  it('updateUser updates fields with timestamp', async () => {
    mockUpdate.mockResolvedValueOnce(undefined);

    await updateUser('u1', {name: 'Updated', role: 'leader'});

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Updated',
        role: 'leader',
        updatedAt: 'SERVER_TIMESTAMP',
      }),
    );
  });

  it('deleteUser calls delete on doc', async () => {
    mockDelete.mockResolvedValueOnce(undefined);

    await deleteUser('u1');

    expect(mockDoc).toHaveBeenCalledWith('u1');
    expect(mockDelete).toHaveBeenCalled();
  });
});

describe('Locations', () => {
  it('getAllLocations returns all locations', async () => {
    mockGet.mockResolvedValueOnce({
      docs: [
        {data: () => ({locationId: 'l1', name: 'Office', isActive: true})},
        {data: () => ({locationId: 'l2', name: 'Warehouse', isActive: false})},
      ],
    });

    const locations = await getAllLocations();
    expect(locations).toHaveLength(2);
  });

  it('createLocation adds doc and sets locationId', async () => {
    const mockRef = {id: 'new-loc-id', update: jest.fn()};
    mockAdd.mockResolvedValueOnce(mockRef);

    const id = await createLocation({
      name: 'New Office',
      lat: 12.97,
      lng: 77.59,
      radius: 200,
      isActive: true,
      allowedRoles: ['admin', 'user'],
    });

    expect(id).toBe('new-loc-id');
    expect(mockAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'New Office',
        lat: 12.97,
        createdAt: 'SERVER_TIMESTAMP',
      }),
    );
    expect(mockRef.update).toHaveBeenCalledWith({locationId: 'new-loc-id'});
  });

  it('updateLocation updates fields', async () => {
    mockUpdate.mockResolvedValueOnce(undefined);

    await updateLocation('l1', {name: 'Updated Office', radius: 300});

    expect(mockDoc).toHaveBeenCalledWith('l1');
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Updated Office',
        radius: 300,
        updatedAt: 'SERVER_TIMESTAMP',
      }),
    );
  });

  it('deleteLocation deletes the doc', async () => {
    mockDelete.mockResolvedValueOnce(undefined);

    await deleteLocation('l1');

    expect(mockDoc).toHaveBeenCalledWith('l1');
    expect(mockDelete).toHaveBeenCalled();
  });
});

describe('Teams', () => {
  it('createTeam creates doc and sets teamId', async () => {
    const mockRef = {id: 'team-123', update: jest.fn()};
    mockAdd.mockResolvedValueOnce(mockRef);

    const id = await createTeam('Engineering', 'leader1', ['u1', 'u2']);

    expect(id).toBe('team-123');
    expect(mockAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        teamName: 'Engineering',
        leaderId: 'leader1',
        memberIds: ['u1', 'u2'],
      }),
    );
  });

  it('getAllTeams returns team list', async () => {
    mockGet.mockResolvedValueOnce({
      docs: [{data: () => ({teamId: 't1', teamName: 'Eng'})}],
    });

    const teams = await getAllTeams();
    expect(teams).toHaveLength(1);
    expect(teams[0].teamName).toBe('Eng');
  });

  it('deleteTeam deletes the doc', async () => {
    mockDelete.mockResolvedValueOnce(undefined);

    await deleteTeam('t1');

    expect(mockDoc).toHaveBeenCalledWith('t1');
    expect(mockDelete).toHaveBeenCalled();
  });
});

describe('Attendance', () => {
  it('findOpenAttendance returns record when found', async () => {
    mockGet.mockResolvedValueOnce({
      empty: false,
      docs: [
        {
          data: () => ({
            attendanceId: 'att-1',
            userId: 'u1',
            locationId: 'l1',
            checkOutTime: null,
          }),
        },
      ],
    });

    const record = await findOpenAttendance('u1', 'l1');
    expect(record).toEqual(expect.objectContaining({attendanceId: 'att-1'}));
  });

  it('findOpenAttendance returns null when none found', async () => {
    mockGet.mockResolvedValueOnce({empty: true});

    const record = await findOpenAttendance('u1', 'l1');
    expect(record).toBeNull();
  });
});

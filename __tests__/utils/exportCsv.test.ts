// Mock react-native modules
jest.mock('react-native', () => ({
  Alert: {alert: jest.fn()},
  Platform: {OS: 'android'},
}));

jest.mock('react-native-share', () => ({
  __esModule: true,
  default: {open: jest.fn()},
}));

const mockWriteFile = jest.fn();
jest.mock('react-native-fs', () => ({
  CachesDirectoryPath: '/mock/cache',
  writeFile: (...args: any[]) => mockWriteFile(...args),
}));

import {exportAttendanceCsv} from '../../src/utils/exportCsv';
import {Alert} from 'react-native';
import Share from 'react-native-share';
import type {AttendanceDoc} from '../../src/types';

beforeEach(() => {
  jest.clearAllMocks();
  mockWriteFile.mockResolvedValue(undefined);
  (Share.open as jest.Mock).mockResolvedValue(undefined);
});

function makeRecord(overrides: Partial<AttendanceDoc> = {}): AttendanceDoc {
  return {
    attendanceId: 'att-1',
    userId: 'u1',
    locationId: 'l1',
    teamId: 'team1',
    checkInTime: {toDate: () => new Date('2026-03-15T09:00:00Z')} as any,
    checkOutTime: {toDate: () => new Date('2026-03-15T10:00:00Z')} as any,
    durationMinutes: 60,
    status: 'present',
    source: 'geofence',
    synced: true,
    createdAt: {} as any,
    updatedAt: {} as any,
    ...overrides,
  };
}

describe('exportAttendanceCsv', () => {
  it('shows alert when no records', async () => {
    await exportAttendanceCsv([]);
    expect(Alert.alert).toHaveBeenCalledWith('No Data', expect.any(String));
    expect(mockWriteFile).not.toHaveBeenCalled();
  });

  it('writes CSV file and opens share dialog', async () => {
    await exportAttendanceCsv([makeRecord()], 'test_export');

    expect(mockWriteFile).toHaveBeenCalledWith(
      '/mock/cache/test_export.csv',
      expect.stringContaining('Attendance ID,User ID'),
      'utf8',
    );

    // Check CSV content includes record data
    const csvContent = mockWriteFile.mock.calls[0][1];
    expect(csvContent).toContain('att-1');
    expect(csvContent).toContain('u1');
    expect(csvContent).toContain('l1');
    expect(csvContent).toContain('present');
    expect(csvContent).toContain('60.0');

    expect(Share.open).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'text/csv',
        filename: 'test_export.csv',
      }),
    );
  });

  it('handles records with null checkOutTime', async () => {
    const record = makeRecord({checkOutTime: null, durationMinutes: null});

    await exportAttendanceCsv([record]);

    const csvContent = mockWriteFile.mock.calls[0][1];
    const lines = csvContent.split('\n');
    expect(lines).toHaveLength(2); // header + 1 row
  });

  it('handles multiple records', async () => {
    const records = [
      makeRecord({attendanceId: 'att-1'}),
      makeRecord({attendanceId: 'att-2', status: 'partial', durationMinutes: 15}),
    ];

    await exportAttendanceCsv(records);

    const csvContent = mockWriteFile.mock.calls[0][1];
    const lines = csvContent.split('\n');
    expect(lines).toHaveLength(3); // header + 2 rows
    expect(csvContent).toContain('att-1');
    expect(csvContent).toContain('att-2');
  });
});

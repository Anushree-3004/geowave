import {Alert, Platform} from 'react-native';
import Share from 'react-native-share';
import RNFS from 'react-native-fs';
import type {AttendanceDoc} from '../types';
import {format} from 'date-fns';

export async function exportAttendanceCsv(
  records: AttendanceDoc[],
  filename: string = 'attendance_export',
): Promise<void> {
  if (records.length === 0) {
    Alert.alert('No Data', 'No records to export.');
    return;
  }

  const header =
    'Attendance ID,User ID,Location ID,Team ID,Check In,Check Out,Duration (min),Status,Source,Synced';
  const rows = records.map(r => {
    const checkIn = r.checkInTime?.toDate?.()
      ? format(r.checkInTime.toDate(), 'yyyy-MM-dd HH:mm:ss')
      : '';
    const checkOut = r.checkOutTime?.toDate?.()
      ? format(r.checkOutTime.toDate(), 'yyyy-MM-dd HH:mm:ss')
      : '';
    return [
      r.attendanceId,
      r.userId,
      r.locationId,
      r.teamId ?? '',
      checkIn,
      checkOut,
      r.durationMinutes?.toFixed(1) ?? '',
      r.status,
      r.source,
      r.synced ? 'yes' : 'no',
    ].join(',');
  });

  const csv = [header, ...rows].join('\n');
  const path = `${RNFS.CachesDirectoryPath}/${filename}.csv`;

  try {
    await RNFS.writeFile(path, csv, 'utf8');
    await Share.open({
      url: Platform.OS === 'android' ? `file://${path}` : path,
      type: 'text/csv',
      filename: `${filename}.csv`,
    });
  } catch (err: any) {
    // User cancelled share dialog
    if (err?.message !== 'User did not share') {
      Alert.alert('Export Error', 'Failed to export attendance data.');
      console.error('[GeoTrack] CSV export error:', err);
    }
  }
}

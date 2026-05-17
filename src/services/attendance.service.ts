import firebaseFirestore from '@react-native-firebase/firestore';
import {firestore} from '../config/firebase';
import {
  createOpenAttendanceRecord,
  finalizeAttendanceRecord,
  updateAttendanceRecord,
  findOpenAttendance,
} from './firestore.service';
import type {AttendanceDoc} from '../types';
import {calculateStatus, calculateDurationMinutes} from '../utils/dwellRules';
import {storage, getActiveSessionKey} from '../storage/mmkv';
import type {AttendanceStatus} from '../types';

export async function handleCheckIn(
  userId: string,
  locationId: string,
  teamId: string | null,
): Promise<string> {
  const attendanceId = await createOpenAttendanceRecord({
    userId,
    locationId,
    teamId,
    checkInTime: firebaseFirestore.FieldValue.serverTimestamp() as any,
    checkOutTime: null,
    durationMinutes: null,
    status: 'tracking',
    source: 'geofence',
    synced: true,
  });

  // Store entry timestamp locally for duration calculation if offline
  storage.set(getActiveSessionKey(locationId), Date.now().toString());

  return attendanceId;
}

export async function handleCheckOut(
  userId: string,
  locationId: string,
): Promise<{status: AttendanceStatus; durationMinutes: number} | null> {
  // Read the open doc first to compute duration client-side, then atomically
  // finalize (copy to a new auto-ID doc + delete open doc) in a transaction.
  const open = await findOpenAttendance(userId, locationId);
  if (!open) {
    return null;
  }

  // Fall back to MMKV-stored entry timestamp if checkInTime hasn't resolved
  // yet (e.g. cached doc with a pending serverTimestamp).
  let checkInMs: number;
  if (open.checkInTime?.toDate) {
    checkInMs = open.checkInTime.toDate().getTime();
  } else {
    const stored = storage.getString(getActiveSessionKey(locationId));
    checkInMs = stored ? parseInt(stored, 10) : Date.now();
  }
  const checkInTime = new Date(checkInMs);
  const checkOutTime = new Date();
  const durationMinutes = calculateDurationMinutes(checkInTime, checkOutTime);
  const status = calculateStatus(durationMinutes);

  const finalized = await finalizeAttendanceRecord(userId, locationId, {
    checkOutTime: firebaseFirestore.FieldValue.serverTimestamp(),
    durationMinutes,
    status,
    synced: true,
  });

  storage.delete(getActiveSessionKey(locationId));

  if (!finalized) {
    return null;
  }
  return {status, durationMinutes};
}

// One-time reconciliation: close stale duplicate "open" attendance records
// left over from the earlier duplicate-check-in bug. For each (userId,
// locationId) pair with more than one record where checkOutTime is null,
// keep the most recent as the active session and mark the rest as 'ignored'
// with a zero duration so they stop appearing as "currently at this location".
export async function reconcileOpenAttendance(userId: string): Promise<number> {
  const snapshot = await firestore
    .collection('attendance')
    .where('userId', '==', userId)
    .where('checkOutTime', '==', null)
    .get();

  if (snapshot.empty) {
    return 0;
  }

  const byLocation = new Map<string, Array<{id: string; data: AttendanceDoc}>>();
  snapshot.docs.forEach(doc => {
    const data = doc.data() as AttendanceDoc;
    const list = byLocation.get(data.locationId) ?? [];
    list.push({id: doc.id, data});
    byLocation.set(data.locationId, list);
  });

  let closedCount = 0;
  const batch = firestore.batch();
  const now = firebaseFirestore.FieldValue.serverTimestamp();

  for (const records of byLocation.values()) {
    if (records.length <= 1) continue;

    // Sort newest check-in first; keep [0], close the rest.
    records.sort((a, b) => {
      const aT = a.data.checkInTime?.toMillis?.() ?? 0;
      const bT = b.data.checkInTime?.toMillis?.() ?? 0;
      return bT - aT;
    });

    for (let i = 1; i < records.length; i++) {
      const ref = firestore.collection('attendance').doc(records[i].id);
      batch.update(ref, {
        checkOutTime: records[i].data.checkInTime,
        durationMinutes: 0,
        status: 'ignored',
        synced: true,
        updatedAt: now,
      });
      closedCount++;
    }
  }

  if (closedCount > 0) {
    await batch.commit();
    console.log(`[GeoTrack] Reconciled ${closedCount} stale open attendance records`);
  }
  return closedCount;
}

export async function handleDwellUpdate(
  userId: string,
  locationId: string,
): Promise<void> {
  const record = await findOpenAttendance(userId, locationId);
  if (!record || record.status !== 'tracking') {
    return;
  }

  // Set an interim durationMinutes from the MMKV entry timestamp so the record
  // shows a time even if the EXIT event is never received. The final checkout
  // will overwrite this with the accurate value.
  const storedMs = storage.getString(getActiveSessionKey(locationId));
  const interimDuration = storedMs
    ? (Date.now() - parseInt(storedMs, 10)) / (1000 * 60)
    : null;

  await updateAttendanceRecord(record.attendanceId, {
    status: 'partial',
    ...(interimDuration != null ? {durationMinutes: interimDuration} : {}),
  });
}

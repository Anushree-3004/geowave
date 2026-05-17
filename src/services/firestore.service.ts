import {firestore} from '../config/firebase';
import firebaseFirestore from '@react-native-firebase/firestore';
import type {
  UserDoc,
  TeamDoc,
  LocationDoc,
  AttendanceDoc,
  AttendanceStatus,
  UserRole,
} from '../types';

// ── Users ──

export async function getUser(uid: string): Promise<UserDoc | null> {
  const doc = await firestore.collection('users').doc(uid).get();
  return doc.exists ? (doc.data() as UserDoc) : null;
}

export async function getUsersByTeam(teamId: string): Promise<UserDoc[]> {
  const snapshot = await firestore
    .collection('users')
    .where('teamId', '==', teamId)
    .get();
  return snapshot.docs.map(doc => doc.data() as UserDoc);
}

export async function getAllUsers(): Promise<UserDoc[]> {
  const snapshot = await firestore.collection('users').get();
  return snapshot.docs.map(doc => doc.data() as UserDoc);
}

export async function updateUserRole(
  uid: string,
  role: UserRole,
): Promise<void> {
  await firestore.collection('users').doc(uid).update({
    role,
    updatedAt: firebaseFirestore.FieldValue.serverTimestamp(),
  });
}

// ── Teams ──

export async function getTeam(teamId: string): Promise<TeamDoc | null> {
  const doc = await firestore.collection('teams').doc(teamId).get();
  return doc.exists ? (doc.data() as TeamDoc) : null;
}

export async function getAllTeams(): Promise<TeamDoc[]> {
  const snapshot = await firestore.collection('teams').get();
  return snapshot.docs.map(doc => doc.data() as TeamDoc);
}

export async function createTeam(
  teamName: string,
  leaderId: string,
  memberIds: string[],
): Promise<string> {
  const now = firebaseFirestore.FieldValue.serverTimestamp();
  const ref = await firestore.collection('teams').add({
    teamName,
    leaderId,
    memberIds,
    createdAt: now,
    updatedAt: now,
  });
  await ref.update({teamId: ref.id});
  return ref.id;
}

// ── Locations ──

export async function getActiveLocations(): Promise<LocationDoc[]> {
  const snapshot = await firestore
    .collection('locations')
    .where('isActive', '==', true)
    .get();
  return snapshot.docs.map(doc => doc.data() as LocationDoc);
}

export async function getAllLocations(): Promise<LocationDoc[]> {
  const snapshot = await firestore.collection('locations').get();
  return snapshot.docs.map(doc => doc.data() as LocationDoc);
}

export async function createLocation(
  data: Omit<LocationDoc, 'locationId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const now = firebaseFirestore.FieldValue.serverTimestamp();
  const ref = await firestore.collection('locations').add({
    ...data,
    createdAt: now,
    updatedAt: now,
  });
  await ref.update({locationId: ref.id});
  return ref.id;
}

export async function updateLocation(
  locationId: string,
  data: Partial<LocationDoc>,
): Promise<void> {
  await firestore.collection('locations').doc(locationId).update({
    ...data,
    updatedAt: firebaseFirestore.FieldValue.serverTimestamp(),
  });
}

export async function deleteLocation(locationId: string): Promise<void> {
  await firestore.collection('locations').doc(locationId).delete();
}

// ── Teams ── (additional)

export async function updateTeam(
  teamId: string,
  data: Partial<Pick<TeamDoc, 'teamName' | 'leaderId' | 'memberIds'>>,
): Promise<void> {
  await firestore.collection('teams').doc(teamId).update({
    ...data,
    updatedAt: firebaseFirestore.FieldValue.serverTimestamp(),
  });
}

export async function deleteTeam(teamId: string): Promise<void> {
  await firestore.collection('teams').doc(teamId).delete();
}

// ── Users ── (additional)

export async function updateUser(
  uid: string,
  data: Partial<Pick<UserDoc, 'name' | 'role' | 'teamId'>>,
): Promise<void> {
  await firestore.collection('users').doc(uid).update({
    ...data,
    updatedAt: firebaseFirestore.FieldValue.serverTimestamp(),
  });
}

export async function deleteUser(uid: string): Promise<void> {
  await firestore.collection('users').doc(uid).delete();
}

// ── Attendance ──

export async function createAttendanceRecord(
  data: Omit<AttendanceDoc, 'attendanceId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const now = firebaseFirestore.FieldValue.serverTimestamp();
  const ref = firestore.collection('attendance').doc();
  await ref.set({
    ...data,
    attendanceId: ref.id,
    createdAt: now,
    updatedAt: now,
  });
  return ref.id;
}

// Deterministic doc ID for an in-progress (open) attendance record.
// Using this ID guarantees concurrent ENTER events from multiple JS contexts
// (foreground + headless task) collide at the Firestore level rather than
// each creating their own duplicate record.
export function openAttendanceDocId(userId: string, locationId: string): string {
  return `${userId}_${locationId}_open`;
}

// Create an open attendance record if one does not already exist.
// Returns the attendanceId of the open record (either newly created or existing).
// Runs in a transaction to be safe across processes.
export async function createOpenAttendanceRecord(
  data: Omit<AttendanceDoc, 'attendanceId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const docId = openAttendanceDocId(data.userId, data.locationId);
  const ref = firestore.collection('attendance').doc(docId);

  return firestore.runTransaction(async tx => {
    const snap = await tx.get(ref);
    const existing = snap.data() as AttendanceDoc | undefined;
    if (existing) {
      return existing.attendanceId ?? docId;
    }
    const now = firebaseFirestore.FieldValue.serverTimestamp();
    tx.set(ref, {
      ...data,
      attendanceId: docId,
      createdAt: now,
      updatedAt: now,
    });
    return docId;
  });
}

// Finalize an open attendance record: copies the open doc to a new auto-ID
// doc with check-out fields applied, then deletes the open doc. This frees
// the deterministic open-ID slot for future check-ins at the same location.
// Returns the final doc's AttendanceDoc, or null if no open record existed.
export async function finalizeAttendanceRecord(
  userId: string,
  locationId: string,
  updates: {
    checkOutTime: FirebaseFirestoreTypes.FieldValue;
    durationMinutes: number;
    status: AttendanceStatus;
    synced: boolean;
  },
): Promise<AttendanceDoc | null> {
  const openRef = firestore
    .collection('attendance')
    .doc(openAttendanceDocId(userId, locationId));
  const finalRef = firestore.collection('attendance').doc();

  return firestore.runTransaction(async tx => {
    const snap = await tx.get(openRef);
    const existing = snap.data() as AttendanceDoc | undefined;
    if (!existing) {
      return null;
    }
    const now = firebaseFirestore.FieldValue.serverTimestamp();
    const finalData = {
      ...existing,
      ...updates,
      attendanceId: finalRef.id,
      updatedAt: now,
    };
    tx.set(finalRef, finalData);
    tx.delete(openRef);
    return finalData as AttendanceDoc;
  });
}

export async function updateAttendanceRecord(
  attendanceId: string,
  data: {
    checkOutTime?: FirebaseFirestoreTypes.FieldValue;
    durationMinutes?: number;
    status?: AttendanceStatus;
    synced?: boolean;
  },
): Promise<void> {
  await firestore.collection('attendance').doc(attendanceId).update({
    ...data,
    updatedAt: firebaseFirestore.FieldValue.serverTimestamp(),
  });
}

// Fetch attendance for a specific user, ordered by check-in time
export async function getAttendanceByUser(
  userId: string,
  limitCount: number = 50,
): Promise<AttendanceDoc[]> {
  const snapshot = await firestore
    .collection('attendance')
    .where('userId', '==', userId)
    .orderBy('checkInTime', 'desc')
    .limit(limitCount)
    .get();
  return snapshot.docs.map(doc => doc.data() as AttendanceDoc);
}

// Fetch attendance for a team (leader view)
export async function getAttendanceByTeam(
  teamId: string,
  limitCount: number = 100,
): Promise<AttendanceDoc[]> {
  const snapshot = await firestore
    .collection('attendance')
    .where('teamId', '==', teamId)
    .orderBy('checkInTime', 'desc')
    .limit(limitCount)
    .get();
  return snapshot.docs.map(doc => doc.data() as AttendanceDoc);
}

// Fetch all attendance (admin view)
export async function getAllAttendance(
  limitCount: number = 200,
): Promise<AttendanceDoc[]> {
  const snapshot = await firestore
    .collection('attendance')
    .orderBy('checkInTime', 'desc')
    .limit(limitCount)
    .get();
  return snapshot.docs.map(doc => doc.data() as AttendanceDoc);
}

// Find open attendance records (no check-out) for a user at a location
export async function findOpenAttendance(
  userId: string,
  locationId: string,
): Promise<AttendanceDoc | null> {
  const snapshot = await firestore
    .collection('attendance')
    .where('userId', '==', userId)
    .where('locationId', '==', locationId)
    .where('checkOutTime', '==', null)
    .limit(1)
    .get();
  if (snapshot.empty) {
    return null;
  }
  return snapshot.docs[0].data() as AttendanceDoc;
}

// Real-time listener for user's attendance
export function onUserAttendanceSnapshot(
  userId: string,
  callback: (records: AttendanceDoc[]) => void,
): () => void {
  return firestore
    .collection('attendance')
    .where('userId', '==', userId)
    .limit(50)
    .onSnapshot(
      snapshot => {
        if (!snapshot) return;
        const records = snapshot.docs
          .map(doc => doc.data() as AttendanceDoc)
          .sort((a, b) => {
            const aTime = a.checkInTime?.toDate?.()?.getTime() ?? 0;
            const bTime = b.checkInTime?.toDate?.()?.getTime() ?? 0;
            return bTime - aTime;
          });
        callback(records);
      },
      error => {
        console.error('[Firestore] onUserAttendanceSnapshot failed:', error.code, error.message);
        callback([]);
      },
    );
}

// Real-time listener for team attendance
export function onTeamAttendanceSnapshot(
  teamId: string,
  callback: (records: AttendanceDoc[]) => void,
): () => void {
  return firestore
    .collection('attendance')
    .where('teamId', '==', teamId)
    .limit(100)
    .onSnapshot(
      snapshot => {
        if (!snapshot) return;
        const records = snapshot.docs
          .map(doc => doc.data() as AttendanceDoc)
          .sort((a, b) => {
            const aTime = a.checkInTime?.toDate?.()?.getTime() ?? 0;
            const bTime = b.checkInTime?.toDate?.()?.getTime() ?? 0;
            return bTime - aTime;
          });
        callback(records);
      },
      error => {
        console.error('[Firestore] onTeamAttendanceSnapshot failed:', error.code, error.message);
        callback([]);
      },
    );
}

// Real-time listener for all attendance (admin view)
export function onAllAttendanceSnapshot(
  callback: (records: AttendanceDoc[]) => void,
): () => void {
  return firestore
    .collection('attendance')
    .orderBy('checkInTime', 'desc')
    .limit(200)
    .onSnapshot(
      snapshot => {
        if (!snapshot) return;
        const records = snapshot.docs.map(doc => doc.data() as AttendanceDoc);
        callback(records);
      },
      error => {
        console.error('[Firestore] onAllAttendanceSnapshot failed:', error.code, error.message);
        callback([]);
      },
    );
}

export async function deleteAttendanceRecord(
  attendanceId: string,
): Promise<void> {
  await firestore.collection('attendance').doc(attendanceId).delete();
}

// We need the Firestore types for the update function
type FirebaseFirestoreTypes = typeof firebaseFirestore;

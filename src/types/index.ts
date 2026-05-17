import type {FirebaseFirestoreTypes} from '@react-native-firebase/firestore';

// ── Roles ──
export type UserRole = 'admin' | 'leader' | 'user';

// ── Attendance Status ──
export type AttendanceStatus = 'tracking' | 'ignored' | 'partial' | 'present';

// ── Firestore Documents ──
export interface UserDoc {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  teamId: string | null;
  createdAt: FirebaseFirestoreTypes.Timestamp;
  updatedAt: FirebaseFirestoreTypes.Timestamp;
}

export interface TeamDoc {
  teamId: string;
  teamName: string;
  leaderId: string;
  memberIds: string[];
  createdAt: FirebaseFirestoreTypes.Timestamp;
  updatedAt: FirebaseFirestoreTypes.Timestamp;
}

export interface LocationDoc {
  locationId: string;
  name: string;
  lat: number;
  lng: number;
  radius: number;
  allowedRoles: UserRole[];
  isActive: boolean;
  createdAt: FirebaseFirestoreTypes.Timestamp;
  updatedAt: FirebaseFirestoreTypes.Timestamp;
}

export interface AttendanceDoc {
  attendanceId: string;
  userId: string;
  locationId: string;
  teamId: string | null;
  checkInTime: FirebaseFirestoreTypes.Timestamp;
  checkOutTime: FirebaseFirestoreTypes.Timestamp | null;
  durationMinutes: number | null;
  status: AttendanceStatus;
  source: 'geofence' | 'manual';
  synced: boolean;
  createdAt: FirebaseFirestoreTypes.Timestamp;
  updatedAt: FirebaseFirestoreTypes.Timestamp;
}

// ── Geofence Event ──
export interface GeofenceEvent {
  identifier: string;
  action: 'ENTER' | 'EXIT' | 'DWELL';
  location: {
    coords: {
      latitude: number;
      longitude: number;
      accuracy: number;
    };
    timestamp: string;
  };
  extras?: Record<string, unknown>;
}

// ── Offline Queue ──
export interface OfflineQueueItem {
  id: string;
  operation: 'create' | 'update';
  collection: string;
  documentId: string;
  data: Record<string, unknown>;
  timestamp: number;
  retryCount: number;
}

// ── Dwell Rule Config ──
export interface DwellRuleConfig {
  ignoreThresholdMinutes: number;
  partialThresholdMinutes: number;
}

// ── Auth Context ──
export interface AuthState {
  user: {uid: string; email: string | null} | null;
  userDoc: UserDoc | null;
  loading: boolean;
  error: string | null;
}

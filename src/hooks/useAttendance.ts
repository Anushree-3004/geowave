import {useEffect, useState} from 'react';
import type {AttendanceDoc} from '../types';
import {useAuth} from './useAuth';
import {
  onUserAttendanceSnapshot,
  onTeamAttendanceSnapshot,
  onAllAttendanceSnapshot,
} from '../services/firestore.service';
import {reconcileOpenAttendance} from '../services/attendance.service';

export function useUserAttendance() {
  const {user} = useAuth();
  const [records, setRecords] = useState<AttendanceDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setRecords([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    // Close any stale duplicate "open" records from the earlier bug so they
    // stop showing as multiple "currently at this location" entries.
    reconcileOpenAttendance(user.uid).catch(err =>
      console.warn('[GeoTrack] reconcileOpenAttendance failed:', err),
    );

    const unsubscribe = onUserAttendanceSnapshot(user.uid, data => {
      setRecords(data);
      setLoading(false);
    });

    return unsubscribe;
  }, [user?.uid]);

  return {records, loading};
}

export function useTeamAttendance(teamId: string | null) {
  const [records, setRecords] = useState<AttendanceDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!teamId) {
      setRecords([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = onTeamAttendanceSnapshot(teamId, data => {
      setRecords(data);
      setLoading(false);
    });

    return unsubscribe;
  }, [teamId]);

  return {records, loading};
}

export function useAllAttendance() {
  const [records, setRecords] = useState<AttendanceDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = onAllAttendanceSnapshot(data => {
      setRecords(data);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return {records, loading};
}

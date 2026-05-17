import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import type {AttendanceDoc} from '../types';
import {StatusBadge} from './StatusBadge';
import {formatRelativeDate, formatDuration} from '../utils/dateHelpers';
import {colors, spacing, borderRadius, typography, shadows} from '../config/theme';

interface Props {
  record: AttendanceDoc;
  showUser?: boolean;
  userName?: string;
}

export function AttendanceCard({record, showUser, userName}: Props) {
  const checkIn = record.checkInTime?.toDate?.();

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.left}>
          {showUser && userName ? (
            <Text style={styles.userName} numberOfLines={1}>{userName}</Text>
          ) : null}
          <Text style={styles.date}>{checkIn ? formatRelativeDate(checkIn) : '—'}</Text>
          {record.durationMinutes != null ? (
            <Text style={styles.meta}>{formatDuration(record.durationMinutes)}</Text>
          ) : record.status === 'tracking' ? (
            <Text style={styles.live}>Live</Text>
          ) : null}
        </View>
        <StatusBadge status={record.status} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  left: {gap: 3},
  userName: {...typography.bodyBold},
  date: {fontSize: 13, color: colors.textSecondary, fontWeight: '400'},
  meta: {...typography.caption},
  live: {fontSize: 11, fontWeight: '700', color: colors.warning, letterSpacing: 0.5, textTransform: 'uppercase'},
});

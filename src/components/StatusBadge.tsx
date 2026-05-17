import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import type {AttendanceStatus} from '../types';
import {colors, borderRadius} from '../config/theme';

const STATUS_CONFIG: Record<AttendanceStatus, {label: string; color: string; bg: string}> = {
  tracking: {label: 'Tracking', color: colors.warning, bg: colors.warningLight},
  present:  {label: 'Present',  color: colors.success, bg: colors.successLight},
  partial:  {label: 'Partial',  color: colors.warning, bg: colors.warningLight},
  ignored:  {label: 'Ignored',  color: colors.textTertiary, bg: colors.surfaceSecondary},
};

export function StatusBadge({status}: {status: AttendanceStatus}) {
  const {label, color, bg} = STATUS_CONFIG[status];
  return (
    <View style={[styles.badge, {backgroundColor: bg}]}>
      <View style={[styles.dot, {backgroundColor: color}]} />
      <Text style={[styles.label, {color}]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  dot: {width: 5, height: 5, borderRadius: 3},
  label: {fontSize: 11, fontWeight: '600'},
});

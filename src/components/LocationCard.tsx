import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import type {LocationDoc} from '../types';
import {colors, spacing, borderRadius, typography, shadows} from '../config/theme';

interface Props {
  location: LocationDoc;
}

export function LocationCard({location}: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.name} numberOfLines={1}>{location.name}</Text>
        <View style={[styles.badge, {backgroundColor: location.isActive ? colors.successLight : colors.surfaceSecondary}]}>
          <View style={[styles.dot, {backgroundColor: location.isActive ? colors.success : colors.textTertiary}]} />
          <Text style={[styles.badgeText, {color: location.isActive ? colors.success : colors.textTertiary}]}>
            {location.isActive ? 'Active' : 'Inactive'}
          </Text>
        </View>
      </View>
      <Text style={styles.radius}>{location.radius}m radius</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  row: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4},
  name: {...typography.bodyBold, flex: 1, marginRight: spacing.sm},
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: borderRadius.full,
  },
  dot: {width: 5, height: 5, borderRadius: 3},
  badgeText: {fontSize: 11, fontWeight: '600'},
  radius: {...typography.caption},
});

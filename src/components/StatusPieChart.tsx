import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors, spacing, borderRadius, typography} from '../config/theme';

interface Segment {
  label: string;
  count: number;
  color: string;
}

interface Props {
  segments: Segment[];
  title?: string;
}

export function StatusPieChart({segments, title}: Props) {
  const total = segments.reduce((sum, s) => sum + s.count, 0);

  return (
    <View style={styles.container}>
      {title && <Text style={styles.title}>{title}</Text>}
      <View style={styles.barTrack}>
        {segments.map((seg, idx) => {
          const width = total > 0 ? (seg.count / total) * 100 : 0;
          if (width === 0) return null;
          return (
            <View
              key={idx}
              style={[styles.barSegment, {width: `${width}%`, backgroundColor: seg.color},
                idx === 0 && styles.barFirst, idx === segments.length - 1 && styles.barLast]}
            />
          );
        })}
      </View>
      <View style={styles.legend}>
        {segments.map((seg, idx) => (
          <View key={idx} style={styles.legendItem}>
            <View style={[styles.legendDot, {backgroundColor: seg.color}]} />
            <Text style={styles.legendLabel}>{seg.label}</Text>
            <Text style={styles.legendCount}>{seg.count}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md,
    padding: spacing.lg, marginVertical: spacing.sm,
    borderWidth: 1, borderColor: colors.border,
  },
  title: {...typography.h3, marginBottom: spacing.md},
  barTrack: {flexDirection: 'row', height: 20, borderRadius: borderRadius.sm, overflow: 'hidden', backgroundColor: colors.surfaceSecondary},
  barSegment: {height: '100%'},
  barFirst: {borderTopLeftRadius: borderRadius.sm, borderBottomLeftRadius: borderRadius.sm},
  barLast: {borderTopRightRadius: borderRadius.sm, borderBottomRightRadius: borderRadius.sm},
  legend: {flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.md, gap: spacing.lg},
  legendItem: {flexDirection: 'row', alignItems: 'center', gap: spacing.xs},
  legendDot: {width: 8, height: 8, borderRadius: 4},
  legendLabel: {...typography.caption},
  legendCount: {...typography.captionBold},
});

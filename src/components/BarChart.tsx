import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {colors, spacing, borderRadius} from '../config/theme';

interface BarData {
  label: string;
  value: number;
  maxValue: number;
  color?: string;
}

interface Props {
  data: BarData[];
  height?: number;
  title?: string;
}

const BAR_W   = 14; // bar width in scroll mode
const BAR_GAP = 14; // gap between bars in scroll mode
const COL_W   = BAR_W + BAR_GAP;
const Y_W     = 26; // fixed y-axis column width
const LABEL_H = 28; // reserved height below bars for x-axis labels

export function BarChart({data, height = 160, title}: Props) {
  if (!data.length) return null;

  const maxVal     = Math.max(...data.map(d => d.value), 1);
  const midVal     = Math.round(maxVal / 2);
  const plotH      = height - LABEL_H;
  const needsScroll = data.length > 9;

  // Show x-axis label every Nth bar so they don't overlap
  const labelStep =
    data.length <= 7  ? 1
    : data.length <= 14 ? 2
    : data.length <= 31 ? 5
    : 7;

  function barHeight(value: number) {
    if (value === 0) return 0;
    return Math.max((value / maxVal) * (plotH - 4), 3);
  }

  const barColumns = (
    <>
      {data.map((item, i) => {
        const bh        = barHeight(item.value);
        const isEmpty   = item.value === 0;
        const showLabel = i % labelStep === 0 || i === data.length - 1;

        return (
          <View key={i} style={[styles.col, needsScroll && {width: COL_W}]}>
            {/* value chip — only when few bars */}
            {!needsScroll && item.value > 0 && (
              <Text style={styles.valLabel}>{item.value}</Text>
            )}

            {/* bar */}
            <View style={[styles.barTrack, {height: plotH}]}>
              <View
                style={[
                  styles.bar,
                  {
                    height: bh,
                    width: needsScroll ? BAR_W : '60%',
                    backgroundColor: isEmpty ? colors.border : (item.color ?? colors.primary),
                    opacity: isEmpty ? 0.3 : 1,
                  },
                ]}
              />
            </View>

            {/* x-axis label */}
            <Text
              numberOfLines={2}
              style={[styles.xLabel, !showLabel && {color: 'transparent'}]}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      {title && (
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          {needsScroll && <Text style={styles.hint}>scroll →</Text>}
        </View>
      )}

      <View style={styles.row}>
        {/* Y-axis (fixed, doesn't scroll) */}
        <View style={[styles.yAxis, {height: plotH}]}>
          <Text style={styles.yLabel}>{maxVal}</Text>
          <Text style={styles.yLabel}>{midVal}</Text>
          <Text style={styles.yLabel}>0</Text>
        </View>

        {/* Chart body — gridlines stay fixed, bars scroll */}
        <View style={styles.chartBody}>
          {/* Gridlines — positioned absolutely so they don't scroll */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {[0, 0.5, 1].map((frac, i) => (
              <View
                key={i}
                style={[
                  styles.gridLine,
                  {top: frac * plotH},
                  i === 2 && styles.zeroLine,
                ]}
              />
            ))}
          </View>

          {needsScroll ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              bounces={false}
              style={{flex: 1}}>
              <View style={styles.barsRow}>{barColumns}</View>
            </ScrollView>
          ) : (
            <View style={styles.barsRow}>{barColumns}</View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  title: {fontSize: 14, fontWeight: '600', color: colors.textPrimary},
  hint: {fontSize: 11, color: colors.textTertiary, fontStyle: 'italic'},

  row: {flexDirection: 'row'},

  yAxis: {
    width: Y_W,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: spacing.xs,
    marginBottom: LABEL_H,
  },
  yLabel: {fontSize: 10, color: colors.textTertiary, lineHeight: 12},

  chartBody: {flex: 1, overflow: 'hidden'},

  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  zeroLine: {backgroundColor: colors.divider},

  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    flex: 1,
  },
  col: {
    flex: 1,
    alignItems: 'center',
  },
  valLabel: {
    fontSize: 10,
    color: colors.textTertiary,
    marginBottom: 2,
  },
  barTrack: {
    justifyContent: 'flex-end',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  bar: {
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  xLabel: {
    fontSize: 9,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 12,
    height: LABEL_H - 4,
  },
});

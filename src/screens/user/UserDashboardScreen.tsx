import React from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useAuth} from '../../hooks/useAuth';
import {useUserAttendance} from '../../hooks/useAttendance';
import {useGeofence} from '../../hooks/useGeofence';
import {useOfflineSync} from '../../hooks/useOfflineSync';
import {signOut} from '../../services/auth.service';
import {formatDuration} from '../../utils/dateHelpers';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';

const STATUSBAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight ?? 24 : 44;

export function UserDashboardScreen() {
  const {userDoc} = useAuth();
  const {records, loading} = useUserAttendance();
  const {isMonitoring} = useGeofence();
  const {pendingCount} = useOfflineSync();

  // Use the same set as AttendanceHistoryScreen so stats always match history
  const visible = records.filter(r => r.status !== 'ignored');

  const presentAll   = visible.filter(r => r.status === 'present').length;
  const partialAll   = visible.filter(r => r.status === 'partial').length;
  const totalMinutes = visible
    .filter(r => r.durationMinutes != null)
    .reduce((sum, r) => sum + r.durationMinutes!, 0);
  const isActive = records.some(r => r.status === 'tracking');

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />

      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good day,</Text>
          <Text style={styles.name}>{userDoc?.name ?? 'User'}</Text>
        </View>
        <TouchableOpacity style={styles.iconBtn} onPress={signOut}>
          <Icon name="logout" size={18} color={colors.textTertiary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Status pill */}
        <View style={styles.statusRow}>
          <View style={[styles.statusPill, {backgroundColor: isMonitoring ? colors.successLight : colors.surfaceSecondary}]}>
            <View style={[styles.statusDot, {backgroundColor: isMonitoring ? colors.success : colors.textTertiary}]} />
            <Text style={[styles.statusText, {color: isMonitoring ? colors.success : colors.textTertiary}]}>
              {isMonitoring ? 'Monitoring active' : 'Monitoring off'}
            </Text>
          </View>
          {isActive && (
            <View style={[styles.statusPill, {backgroundColor: colors.warningLight}]}>
              <View style={[styles.statusDot, {backgroundColor: colors.warning}]} />
              <Text style={[styles.statusText, {color: colors.warning}]}>Live session</Text>
            </View>
          )}
          {pendingCount > 0 && (
            <View style={[styles.statusPill, {backgroundColor: colors.warningLight}]}>
              <Icon name="cloud-sync-outline" size={12} color={colors.warning} />
              <Text style={[styles.statusText, {color: colors.warning}]}>{pendingCount} pending</Text>
            </View>
          )}
        </View>

        {/* All time */}
        <Text style={styles.sectionLabel}>All time</Text>
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, {color: colors.success}]}>{presentAll}</Text>
            <Text style={styles.statLabel}>Present</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, {color: colors.warning}]}>{partialAll}</Text>
            <Text style={styles.statLabel}>Partial</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {totalMinutes > 0 ? formatDuration(totalMinutes) : '—'}
            </Text>
            <Text style={styles.statLabel}>Total time</Text>
          </View>
        </View>

        {loading && (
          <ActivityIndicator size="small" color={colors.textTertiary} style={{marginTop: spacing.xl}} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  header: {
    backgroundColor: colors.surface,
    paddingTop: STATUSBAR_HEIGHT + spacing.sm,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.sm,
  },
  greeting: {...typography.caption, marginBottom: 2},
  name: {...typography.h2},
  iconBtn: {
    width: 36, height: 36, borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceSecondary, alignItems: 'center', justifyContent: 'center',
  },
  scroll: {padding: spacing.xl, paddingBottom: spacing.xxxl * 2},
  statusRow: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xxl},
  statusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full,
  },
  statusDot: {width: 6, height: 6, borderRadius: 3},
  statusText: {fontSize: 12, fontWeight: '500'},
  sectionLabel: {...typography.label, marginBottom: spacing.md},
  statsCard: {
    backgroundColor: colors.surface, borderRadius: borderRadius.lg,
    flexDirection: 'row', ...shadows.sm,
  },
  statItem: {flex: 1, alignItems: 'center', paddingVertical: spacing.xxl},
  statDivider: {width: 1, backgroundColor: colors.border, marginVertical: spacing.lg},
  statValue: {...typography.stat, marginBottom: 4},
  statLabel: {...typography.caption},
});

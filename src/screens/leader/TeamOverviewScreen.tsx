import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useAuth} from '../../hooks/useAuth';
import {useTeamAttendance} from '../../hooks/useAttendance';
import {getUsersByTeam} from '../../services/firestore.service';
import {signOut} from '../../services/auth.service';
import {StatusBadge} from '../../components/StatusBadge';
import type {UserDoc, AttendanceDoc} from '../../types';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';

const STATUSBAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight ?? 24 : 44;

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export function TeamOverviewScreen() {
  const {userDoc} = useAuth();
  const {records, loading} = useTeamAttendance(userDoc?.teamId ?? null);
  const [members, setMembers] = useState<UserDoc[]>([]);

  useEffect(() => {
    if (userDoc?.teamId) getUsersByTeam(userDoc.teamId).then(setMembers);
  }, [userDoc?.teamId]);

  const today = new Date().toDateString();

  const monthStart = useMemo(() => {
    const d = new Date();
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  // Per-member latest record today (for member list status badges)
  const todayByUser = useMemo(() => {
    const map = new Map<string, AttendanceDoc>();
    for (const r of records) {
      const date = r.checkInTime?.toDate?.();
      if (date && date.toDateString() === today && !map.has(r.userId)) {
        map.set(r.userId, r);
      }
    }
    return map;
  }, [records, today]);

  // Month-level summary counts (meaningful even on non-working days)
  const monthRecords   = useMemo(() => records.filter(r => {
    const d = r.checkInTime?.toDate?.();
    return d ? d >= monthStart : false;
  }), [records, monthStart]);

  const presentCount  = useMemo(() => monthRecords.filter(r => r.status === 'present').length,  [monthRecords]);
  const partialCount  = useMemo(() => monthRecords.filter(r => r.status === 'partial').length,   [monthRecords]);
  const trackingCount = useMemo(() => records.filter(r => r.status === 'tracking').length,       [records]);
  const absentCount   = Math.max(0, members.length - todayByUser.size);

  const ListHeader = (
    <View style={styles.headerContent}>
      <View style={styles.statsCard}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, {color: colors.success}]}>{presentCount}</Text>
          <Text style={styles.statLabel}>Present</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, {color: colors.warning}]}>{partialCount}</Text>
          <Text style={styles.statLabel}>Partial</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, {color: colors.primary}]}>{trackingCount}</Text>
          <Text style={styles.statLabel}>Live</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{absentCount}</Text>
          <Text style={styles.statLabel}>Out today</Text>
        </View>
      </View>

      <Text style={styles.sectionLabel}>Members — today</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Team Overview</Text>
          <Text style={styles.name}>{userDoc?.name ?? 'Leader'}</Text>
        </View>
        <TouchableOpacity style={styles.iconBtn} onPress={signOut}>
          <Icon name="logout" size={18} color={colors.textTertiary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={members}
        keyExtractor={item => item.uid}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={ListHeader}
        renderItem={({item}) => {
          const attendance = todayByUser.get(item.uid);
          return (
            <View style={styles.memberRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
              </View>
              <Text style={styles.memberName}>{item.name}</Text>
              {attendance
                ? <StatusBadge status={attendance.status} />
                : <Text style={styles.absent}>Absent</Text>
              }
            </View>
          );
        }}
        ListEmptyComponent={
          loading
            ? <ActivityIndicator size="large" color={colors.textTertiary} style={{marginTop: 60}} />
            : null
        }
      />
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
  list: {padding: spacing.lg, paddingBottom: spacing.xxxl * 2},
  headerContent: {marginBottom: spacing.md},
  statsCard: {
    backgroundColor: colors.surface, borderRadius: borderRadius.lg,
    flexDirection: 'row', ...shadows.sm, marginBottom: spacing.xxl,
  },
  statItem: {flex: 1, alignItems: 'center', paddingVertical: spacing.xl},
  statDivider: {width: 1, backgroundColor: colors.border, marginVertical: spacing.lg},
  statValue: {fontSize: 22, fontWeight: '700', color: colors.textPrimary, marginBottom: 4},
  statLabel: {...typography.caption},
  sectionLabel: {...typography.label, marginBottom: spacing.md},
  memberRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: borderRadius.lg,
    padding: spacing.lg, marginBottom: spacing.sm, ...shadows.sm,
  },
  avatar: {
    width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  avatarText: {fontSize: 12, fontWeight: '700', color: colors.primary},
  memberName: {...typography.bodyBold, flex: 1},
  absent: {...typography.caption, fontStyle: 'italic'},
});

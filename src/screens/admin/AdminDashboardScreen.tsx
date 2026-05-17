import React, {useEffect, useState} from 'react';
import {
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
import {useAllAttendance} from '../../hooks/useAttendance';
import {getAllUsers, getAllLocations} from '../../services/firestore.service';
import {signOut} from '../../services/auth.service';
import {AttendanceCard} from '../../components/AttendanceCard';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';
import type {UserDoc} from '../../types';

const STATUSBAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight ?? 24 : 44;

export function AdminDashboardScreen({navigation}: {navigation: any}) {
  const {userDoc} = useAuth();
  const {records, loading} = useAllAttendance();
  const [userCount, setUserCount] = useState(0);
  const [locationCount, setLocationCount] = useState(0);
  const [users, setUsers] = useState<UserDoc[]>([]);
  useEffect(() => {
    getAllUsers().then(u => { setUsers(u); setUserCount(u.length); });
    getAllLocations().then(l => setLocationCount(l.length));
  }, []);

  const userMap = new Map(users.map(u => [u.uid, u.name]));

  const monthStart = (() => { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d; })();

  const todayRecords = records.filter(r => {
    const date = r.checkInTime?.toDate?.();
    return date ? date.toDateString() === new Date().toDateString() : false;
  });

  const monthRecords = records.filter(r => {
    const date = r.checkInTime?.toDate?.();
    return date ? date >= monthStart : false;
  });

  const presentCount = monthRecords.filter(r => r.status === 'present').length;
  const partialCount = monthRecords.filter(r => r.status === 'partial').length;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />

      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.name}>{userDoc?.name ?? 'Admin'}</Text>
        </View>
        <TouchableOpacity style={styles.iconBtn} onPress={signOut}>
          <Icon name="logout" size={18} color={colors.textTertiary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={todayRecords}
        keyExtractor={item => item.attendanceId}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            {/* 2x2 stat grid */}
            <View style={styles.grid}>
              <View style={styles.gridCard}>
                <Text style={styles.gridValue}>{userCount}</Text>
                <Text style={styles.gridLabel}>Users</Text>
              </View>
              <View style={styles.gridCard}>
                <Text style={styles.gridValue}>{locationCount}</Text>
                <Text style={styles.gridLabel}>Locations</Text>
              </View>
              <View style={styles.gridCard}>
                <Text style={[styles.gridValue, {color: colors.success}]}>{presentCount}</Text>
                <Text style={styles.gridLabel}>Present (month)</Text>
              </View>
              <View style={styles.gridCard}>
                <Text style={[styles.gridValue, {color: colors.warning}]}>{partialCount}</Text>
                <Text style={styles.gridLabel}>Partial (month)</Text>
              </View>
            </View>

            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Today's Attendance</Text>
              {todayRecords.length > 0 && (
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>{todayRecords.length}</Text>
                </View>
              )}
            </View>
          </View>
        }
        renderItem={({item}) => (
          <TouchableOpacity onPress={() => navigation.navigate('EditAttendance', {record: item})}>
            <AttendanceCard record={item} showUser userName={userMap.get(item.userId) ?? item.userId} />
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="calendar-blank-outline" size={36} color={colors.border} />
            <Text style={styles.emptyText}>{loading ? 'Loading…' : 'No records today'}</Text>
          </View>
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
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xxl},
  gridCard: {
    flex: 1, minWidth: '45%', backgroundColor: colors.surface,
    borderRadius: borderRadius.lg, padding: spacing.xl, ...shadows.sm,
  },
  gridValue: {...typography.stat, marginBottom: 4},
  gridLabel: {...typography.caption},
  sectionRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md},
  sectionTitle: {...typography.h3},
  countBadge: {
    backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm, paddingVertical: 2,
  },
  countText: {...typography.caption, fontWeight: '600'},
  empty: {alignItems: 'center', marginTop: 60, gap: spacing.md},
  emptyText: {...typography.body},
});

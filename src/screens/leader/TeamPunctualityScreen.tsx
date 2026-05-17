import React, {useEffect, useState} from 'react';
import {ActivityIndicator, FlatList, StyleSheet, Text, View} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useAuth} from '../../hooks/useAuth';
import {useTeamAttendance} from '../../hooks/useAttendance';
import {getUsersByTeam} from '../../services/firestore.service';
import {ScreenHeader} from '../../components/ScreenHeader';
import type {UserDoc} from '../../types';
import {formatDuration} from '../../utils/dateHelpers';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';

interface MemberStats {
  uid: string;
  name: string;
  totalRecords: number;
  presentCount: number;
  partialCount: number;
  avgDuration: number;
}

export function TeamPunctualityScreen() {
  const {userDoc} = useAuth();
  const {records, loading} = useTeamAttendance(userDoc?.teamId ?? null);
  const [members, setMembers] = useState<UserDoc[]>([]);

  useEffect(() => {
    if (userDoc?.teamId) getUsersByTeam(userDoc.teamId).then(setMembers);
  }, [userDoc?.teamId]);

  const stats: MemberStats[] = members.map(member => {
    const mr = records.filter(r => r.userId === member.uid && r.status !== 'ignored' && r.status !== 'tracking');
    const presentCount = mr.filter(r => r.status === 'present').length;
    const partialCount = mr.filter(r => r.status === 'partial').length;
    const durs = mr.filter(r => r.durationMinutes != null).map(r => r.durationMinutes!);
    const avgDuration = durs.length > 0 ? durs.reduce((a, b) => a + b, 0) / durs.length : 0;
    return {uid: member.uid, name: member.name, totalRecords: mr.length, presentCount, partialCount, avgDuration};
  });

  return (
    <View style={styles.container}>
      <ScreenHeader title="Punctuality" />
      <FlatList
        data={stats}
        keyExtractor={item => item.uid}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({item}) => {
          const rate = item.totalRecords > 0 ? Math.round((item.presentCount / item.totalRecords) * 100) : 0;
          const rateColor = rate >= 80 ? colors.success : rate >= 50 ? colors.warning : colors.error;
          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.memberName}>{item.name}</Text>
                <Text style={[styles.rate, {color: rateColor}]}>
                  {item.totalRecords > 0 ? `${rate}%` : '—'}
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, {width: `${rate}%`, backgroundColor: rateColor}]} />
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.meta}>{item.presentCount} present · {item.partialCount} partial</Text>
                {item.avgDuration > 0 && (
                  <Text style={styles.meta}>{formatDuration(item.avgDuration)} avg</Text>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            {loading
              ? <ActivityIndicator size="large" color={colors.textTertiary} />
              : <>
                  <Icon name="chart-bar" size={36} color={colors.border} />
                  <Text style={styles.emptyText}>No data available</Text>
                </>
            }
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  list: {padding: spacing.lg, paddingBottom: spacing.xxxl * 2},
  card: {
    backgroundColor: colors.surface, borderRadius: borderRadius.lg,
    padding: spacing.lg, marginBottom: spacing.sm, ...shadows.sm,
  },
  cardTop: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md},
  memberName: {...typography.bodyBold},
  rate: {fontSize: 18, fontWeight: '700'},
  progressTrack: {height: 4, backgroundColor: colors.surfaceSecondary, borderRadius: 2, overflow: 'hidden', marginBottom: spacing.sm},
  progressFill: {height: '100%', borderRadius: 2},
  metaRow: {flexDirection: 'row', justifyContent: 'space-between'},
  meta: {...typography.caption},
  empty: {alignItems: 'center', marginTop: 80, gap: spacing.md},
  emptyText: {...typography.body},
});

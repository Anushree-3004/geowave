import React, {useEffect, useState} from 'react';
import {ActivityIndicator, FlatList, StyleSheet, Text, View} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useAuth} from '../../hooks/useAuth';
import {useTeamAttendance} from '../../hooks/useAttendance';
import {getUsersByTeam} from '../../services/firestore.service';
import {AttendanceCard} from '../../components/AttendanceCard';
import {ScreenHeader} from '../../components/ScreenHeader';
import type {UserDoc} from '../../types';
import {colors, spacing, typography} from '../../config/theme';

export function TeamAttendanceScreen() {
  const {userDoc} = useAuth();
  const {records, loading} = useTeamAttendance(userDoc?.teamId ?? null);
  const [users, setUsers] = useState<UserDoc[]>([]);

  useEffect(() => {
    if (userDoc?.teamId) getUsersByTeam(userDoc.teamId).then(setUsers);
  }, [userDoc?.teamId]);

  const userMap = new Map(users.map(u => [u.uid, u.name]));

  return (
    <View style={styles.container}>
      <ScreenHeader title="Attendance" />
      <FlatList
        data={records}
        keyExtractor={item => item.attendanceId}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({item}) => (
          <AttendanceCard record={item} showUser userName={userMap.get(item.userId) ?? item.userId} />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            {loading
              ? <ActivityIndicator size="large" color={colors.textTertiary} />
              : <>
                  <Icon name="clipboard-off-outline" size={36} color={colors.border} />
                  <Text style={styles.emptyText}>No records</Text>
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
  empty: {alignItems: 'center', marginTop: 80, gap: spacing.md},
  emptyText: {...typography.body},
});

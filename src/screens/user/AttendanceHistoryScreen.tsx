import React from 'react';
import {ActivityIndicator, FlatList, StyleSheet, Text, View} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useUserAttendance} from '../../hooks/useAttendance';
import {AttendanceCard} from '../../components/AttendanceCard';
import {ScreenHeader} from '../../components/ScreenHeader';
import {colors, spacing, typography} from '../../config/theme';

export function AttendanceHistoryScreen() {
  const {records, loading} = useUserAttendance();
  const visible = records.filter(r => r.status !== 'ignored');

  return (
    <View style={styles.container}>
      <ScreenHeader title="History" />
      <FlatList
        data={visible}
        keyExtractor={item => item.attendanceId}
        renderItem={({item}) => <AttendanceCard record={item} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            {loading
              ? <ActivityIndicator size="large" color={colors.textTertiary} />
              : <>
                  <Icon name="calendar-blank-outline" size={36} color={colors.border} />
                  <Text style={styles.emptyText}>No records yet</Text>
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

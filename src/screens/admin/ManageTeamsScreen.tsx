import React, {useState, useCallback} from 'react';
import {Alert, FlatList, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {getAllTeams, deleteTeam} from '../../services/firestore.service';
import {ScreenHeader} from '../../components/ScreenHeader';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';
import type {TeamDoc} from '../../types';
import {useFocusEffect} from '@react-navigation/native';

export function ManageTeamsScreen({navigation}: {navigation: any}) {
  const [teams, setTeams] = useState<TeamDoc[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTeams = useCallback(() => {
    setLoading(true);
    getAllTeams().then(setTeams).finally(() => setLoading(false));
  }, []);

  useFocusEffect(loadTeams);

  function handleDelete(team: TeamDoc) {
    Alert.alert('Delete Team', `Delete "${team.teamName}"?`, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await deleteTeam(team.teamId);
            setTeams(prev => prev.filter(t => t.teamId !== team.teamId));
          } catch {
            Alert.alert('Error', 'Failed to delete team.');
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={`Teams (${teams.length})`}
        rightAction={
          <TouchableOpacity onPress={() => navigation.navigate('AddEditTeam')} style={styles.addBtn}>
            <Icon name="plus" size={22} color={colors.primary} />
          </TouchableOpacity>
        }
      />
      <FlatList
        data={teams}
        keyExtractor={item => item.teamId}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({item}) => (
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('AddEditTeam', {team: item})}>
            <View style={styles.iconCircle}>
              <Icon name="account-group-outline" size={18} color={colors.primary} />
            </View>
            <View style={styles.info}>
              <Text style={styles.teamName}>{item.teamName}</Text>
              <Text style={styles.detail}>{item.memberIds.length} member{item.memberIds.length !== 1 ? 's' : ''}</Text>
            </View>
            <TouchableOpacity onPress={() => handleDelete(item)} hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
              <Icon name="trash-can-outline" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="account-group-outline" size={36} color={colors.border} />
            <Text style={styles.emptyText}>{loading ? 'Loading…' : 'No teams yet'}</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  addBtn: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center'},
  list: {padding: spacing.lg, paddingBottom: spacing.xxxl * 2},
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: borderRadius.lg,
    padding: spacing.lg, marginBottom: spacing.sm, ...shadows.sm,
  },
  iconCircle: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  info: {flex: 1},
  teamName: {...typography.bodyBold},
  detail: {...typography.caption, marginTop: 2},
  empty: {alignItems: 'center', marginTop: 60, gap: spacing.md},
  emptyText: {...typography.body},
});

import React, {useState, useCallback} from 'react';
import {FlatList, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {getAllUsers} from '../../services/firestore.service';
import {ScreenHeader} from '../../components/ScreenHeader';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';
import type {UserDoc} from '../../types';
import {useFocusEffect} from '@react-navigation/native';

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const ROLE_COLORS: Record<string, string> = {
  admin: '#7C3AED',
  leader: colors.primary,
  user: colors.textTertiary,
};

export function ManageUsersScreen({navigation}: {navigation: any}) {
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(() => {
    setLoading(true);
    getAllUsers().then(setUsers).finally(() => setLoading(false));
  }, []);

  useFocusEffect(loadUsers);

  return (
    <View style={styles.container}>
      <ScreenHeader title={`Users (${users.length})`} />
      <FlatList
        data={users}
        keyExtractor={item => item.uid}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({item}) => (
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('EditUser', {user: item})}>
            <View style={[styles.avatar, {backgroundColor: ROLE_COLORS[item.role] + '20'}]}>
              <Text style={[styles.avatarText, {color: ROLE_COLORS[item.role]}]}>{getInitials(item.name)}</Text>
            </View>
            <View style={styles.info}>
              <Text style={styles.userName}>{item.name}</Text>
              <Text style={styles.userEmail}>{item.email}</Text>
            </View>
            <Icon name="chevron-right" size={18} color={colors.border} />
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="account-off-outline" size={36} color={colors.border} />
            <Text style={styles.emptyText}>{loading ? 'Loading…' : 'No users found'}</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  list: {padding: spacing.lg, paddingBottom: spacing.xxxl * 2},
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: borderRadius.lg,
    padding: spacing.lg, marginBottom: spacing.sm, ...shadows.sm,
  },
  avatar: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  avatarText: {fontSize: 13, fontWeight: '700'},
  info: {flex: 1},
  userName: {...typography.bodyBold},
  userEmail: {...typography.caption, marginTop: 2},
  empty: {alignItems: 'center', marginTop: 60, gap: spacing.md},
  emptyText: {...typography.body},
});

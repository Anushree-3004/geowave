import React, {useState, useEffect} from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {updateUser, deleteUser, getAllTeams} from '../../services/firestore.service';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';
import type {UserDoc, UserRole, TeamDoc} from '../../types';

const ROLES: {key: UserRole; label: string; color: string; bg: string}[] = [
  {key: 'admin',  label: 'Admin',  color: '#7C3AED', bg: '#EDE9FE'},
  {key: 'leader', label: 'Leader', color: colors.primary, bg: colors.primaryLight},
  {key: 'user',   label: 'User',   color: colors.textSecondary, bg: colors.surfaceSecondary},
];

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

export function EditUserScreen({route, navigation}: {route: any; navigation: any}) {
  const userDoc: UserDoc = route.params.user;
  const [name, setName] = useState(userDoc.name);
  const [role, setRole] = useState<UserRole>(userDoc.role);
  const [teamId, setTeamId] = useState(userDoc.teamId ?? '');
  const [teams, setTeams] = useState<TeamDoc[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAllTeams().then(setTeams).catch(() => {});
  }, []);

  async function handleSave() {
    if (!name.trim()) { Alert.alert('Error', 'Name is required.'); return; }
    setSaving(true);
    try {
      await updateUser(userDoc.uid, {name: name.trim(), role, teamId: teamId.trim() || null});
      navigation.goBack();
    } catch {
      Alert.alert('Error', 'Failed to update user.');
    } finally {
      setSaving(false);
    }
  }

  function handleDelete() {
    Alert.alert('Delete User', `Delete ${userDoc.name}? Their attendance history will remain.`, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try { await deleteUser(userDoc.uid); navigation.goBack(); }
          catch { Alert.alert('Error', 'Failed to delete user.'); }
        },
      },
    ]);
  }

  const roleColor = ROLES.find(r => r.key === role)?.color ?? colors.textSecondary;

  return (
    <View style={styles.container}>
<ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* Avatar */}
        <View style={styles.avatarWrap}>
          <View style={[styles.avatar, {backgroundColor: roleColor + '20'}]}>
            <Text style={[styles.avatarText, {color: roleColor}]}>{getInitials(userDoc.name)}</Text>
          </View>
          <Text style={styles.emailLabel}>{userDoc.email}</Text>
        </View>

        {/* Name */}
        <View style={styles.field}>
          <Text style={styles.label}>Name</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Full name"
              placeholderTextColor={colors.textTertiary}
            />
          </View>
        </View>

        {/* Role */}
        <View style={styles.field}>
          <Text style={styles.label}>Role</Text>
          <View style={styles.chipList}>
            {ROLES.map(r => {
              const sel = role === r.key;
              return (
                <TouchableOpacity
                  key={r.key}
                  style={[styles.chip, sel ? {backgroundColor: r.bg, borderColor: r.color} : {}]}
                  onPress={() => setRole(r.key)}>
                  <Text style={[styles.chipText, {color: sel ? r.color : colors.textSecondary}]}>{r.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Team */}
        <View style={styles.field}>
          <Text style={styles.label}>Team</Text>
          <View style={styles.chipList}>
            <TouchableOpacity
              style={[styles.chip, !teamId && styles.chipSel]}
              onPress={() => setTeamId('')}>
              <Text style={[styles.chipText, !teamId && styles.chipTextSel]}>None</Text>
            </TouchableOpacity>
            {teams.map(t => {
              const sel = teamId === t.teamId;
              return (
                <TouchableOpacity key={t.teamId} style={[styles.chip, sel && styles.chipSel]} onPress={() => setTeamId(t.teamId)}>
                  <Text style={[styles.chipText, sel && styles.chipTextSel]}>{t.teamName}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity style={[styles.saveBtn, saving && styles.btnDisabled]} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Changes'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Icon name="trash-can-outline" size={16} color={colors.error} />
          <Text style={styles.deleteBtnText}>Delete User</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  scroll: {padding: spacing.xl, paddingBottom: 60},
  avatarWrap: {alignItems: 'center', marginBottom: spacing.xxl},
  avatar: {
    width: 68, height: 68, borderRadius: 34,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm,
  },
  avatarText: {fontSize: 24, fontWeight: '700'},
  emailLabel: {...typography.caption},
  field: {marginBottom: spacing.xl},
  label: {...typography.label, marginBottom: spacing.md},
  inputWrap: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md,
    borderWidth: 1, borderColor: colors.border, ...shadows.sm,
  },
  input: {padding: spacing.md, fontSize: 15, color: colors.textPrimary},
  chipList: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  chip: {
    paddingHorizontal: spacing.lg, paddingVertical: 8,
    borderRadius: borderRadius.full, backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
  },
  chipSel: {backgroundColor: colors.primary, borderColor: colors.primary},
  chipText: {fontSize: 13, fontWeight: '500', color: colors.textSecondary},
  chipTextSel: {color: colors.textInverse},
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: borderRadius.md,
    padding: spacing.lg, alignItems: 'center', marginTop: spacing.lg, ...shadows.md,
  },
  saveBtnText: {color: colors.textInverse, fontSize: 16, fontWeight: '600'},
  btnDisabled: {opacity: 0.6},
  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    borderRadius: borderRadius.md, padding: spacing.lg, marginTop: spacing.sm,
    backgroundColor: colors.errorLight, borderWidth: 1, borderColor: colors.error,
  },
  deleteBtnText: {color: colors.error, fontSize: 15, fontWeight: '600'},
});

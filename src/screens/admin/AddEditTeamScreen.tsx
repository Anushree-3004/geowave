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
import {createTeam, updateTeam, getAllUsers} from '../../services/firestore.service';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';
import type {TeamDoc, UserDoc} from '../../types';

export function AddEditTeamScreen({route, navigation}: {route: any; navigation: any}) {
  const existing: TeamDoc | undefined = route.params?.team;
  const isEdit = !!existing;

  const [teamName, setTeamName] = useState(existing?.teamName ?? '');
  const [leaderId, setLeaderId] = useState(existing?.leaderId ?? '');
  const [selectedMembers, setSelectedMembers] = useState<string[]>(existing?.memberIds ?? []);
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAllUsers().then(setUsers).catch(() => {});
  }, []);

  const leaders = users.filter(u => u.role === 'leader' || u.role === 'admin');
  const members = users.filter(u => u.role === 'user' || u.role === 'leader');

  function toggleMember(uid: string) {
    setSelectedMembers(prev => prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]);
  }

  async function handleSave() {
    if (!teamName.trim()) { Alert.alert('Error', 'Team name is required.'); return; }
    if (!leaderId) { Alert.alert('Error', 'Please select a leader.'); return; }

    setSaving(true);
    try {
      if (isEdit && existing) {
        await updateTeam(existing.teamId, {teamName: teamName.trim(), leaderId, memberIds: selectedMembers});
      } else {
        await createTeam(teamName.trim(), leaderId, selectedMembers);
      }
      navigation.goBack();
    } catch {
      Alert.alert('Error', 'Failed to save team.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
<ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        <View style={styles.field}>
          <Text style={styles.label}>Team Name</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              value={teamName}
              onChangeText={setTeamName}
              placeholder="e.g. Engineering"
              placeholderTextColor={colors.textTertiary}
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Leader</Text>
          {leaders.length === 0
            ? <Text style={styles.hint}>No leaders or admins found</Text>
            : (
              <View style={styles.chipList}>
                {leaders.map(u => {
                  const sel = leaderId === u.uid;
                  return (
                    <TouchableOpacity key={u.uid} style={[styles.chip, sel && styles.chipSel]} onPress={() => setLeaderId(u.uid)}>
                      <Text style={[styles.chipText, sel && styles.chipTextSel]}>{u.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )
          }
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Members ({selectedMembers.length} selected)</Text>
          {members.length === 0
            ? <Text style={styles.hint}>No users found</Text>
            : (
              <View style={styles.chipList}>
                {members.map(u => {
                  const sel = selectedMembers.includes(u.uid);
                  return (
                    <TouchableOpacity key={u.uid} style={[styles.chip, sel && styles.chipSel]} onPress={() => toggleMember(u.uid)}>
                      <Text style={[styles.chipText, sel && styles.chipTextSel]}>{u.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )
          }
        </View>

        <TouchableOpacity style={[styles.saveBtn, saving && styles.btnDisabled]} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Team'}</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  scroll: {padding: spacing.xl, paddingBottom: 60},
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
  hint: {...typography.caption, fontStyle: 'italic'},
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: borderRadius.md,
    padding: spacing.lg, alignItems: 'center', marginTop: spacing.lg, ...shadows.md,
  },
  saveBtnText: {color: colors.textInverse, fontSize: 16, fontWeight: '600'},
  btnDisabled: {opacity: 0.6},
});

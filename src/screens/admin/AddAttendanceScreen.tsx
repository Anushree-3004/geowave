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
import {createAttendanceRecord, getAllUsers, getAllLocations} from '../../services/firestore.service';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';
import firebaseFirestore from '@react-native-firebase/firestore';
import type {UserDoc, LocationDoc, AttendanceStatus} from '../../types';

const STATUSES: {key: AttendanceStatus; label: string; color: string; bg: string}[] = [
  {key: 'present', label: 'Present', color: colors.success, bg: colors.successLight},
  {key: 'partial', label: 'Partial',  color: colors.warning, bg: colors.warningLight},
  {key: 'tracking', label: 'Tracking', color: colors.warning, bg: colors.warningLight},
];

export function AddAttendanceScreen({navigation}: {navigation: any}) {
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [locations, setLocations] = useState<LocationDoc[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [status, setStatus] = useState<AttendanceStatus>('present');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAllUsers().then(setUsers).catch(() => {});
    getAllLocations().then(setLocations).catch(() => {});
  }, []);

  async function handleSave() {
    if (!selectedUserId || !selectedLocationId) {
      Alert.alert('Missing fields', 'Please select a user and a location.');
      return;
    }

    setSaving(true);
    try {
      const dur = durationMinutes ? parseFloat(durationMinutes) : null;
      const user = users.find(u => u.uid === selectedUserId);

      await createAttendanceRecord({
        userId: selectedUserId,
        locationId: selectedLocationId,
        teamId: user?.teamId ?? null,
        checkInTime: firebaseFirestore.FieldValue.serverTimestamp() as any,
        checkOutTime: status !== 'tracking' ? firebaseFirestore.FieldValue.serverTimestamp() as any : null,
        durationMinutes: dur,
        status,
        source: 'manual',
        synced: true,
        attendanceId: '',
      });
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', 'Failed to create record.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
<ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        <View style={styles.field}>
          <Text style={styles.label}>User</Text>
          <View style={styles.chipList}>
            {users.map(u => {
              const sel = selectedUserId === u.uid;
              return (
                <TouchableOpacity key={u.uid} style={[styles.chip, sel && styles.chipSel]} onPress={() => setSelectedUserId(u.uid)}>
                  <Text style={[styles.chipText, sel && styles.chipTextSel]}>{u.name}</Text>
                </TouchableOpacity>
              );
            })}
            {users.length === 0 && <Text style={styles.hint}>Loading…</Text>}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Location</Text>
          <View style={styles.chipList}>
            {locations.map(l => {
              const sel = selectedLocationId === l.locationId;
              return (
                <TouchableOpacity key={l.locationId} style={[styles.chip, sel && styles.chipSel]} onPress={() => setSelectedLocationId(l.locationId)}>
                  <Text style={[styles.chipText, sel && styles.chipTextSel]}>{l.name}</Text>
                </TouchableOpacity>
              );
            })}
            {locations.length === 0 && <Text style={styles.hint}>Loading…</Text>}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Status</Text>
          <View style={styles.chipList}>
            {STATUSES.map(s => {
              const sel = status === s.key;
              return (
                <TouchableOpacity
                  key={s.key}
                  style={[styles.chip, {backgroundColor: sel ? s.bg : colors.surfaceSecondary, borderColor: sel ? s.color : colors.border}]}
                  onPress={() => setStatus(s.key)}>
                  <Text style={[styles.chipText, {color: sel ? s.color : colors.textSecondary}]}>{s.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Duration (minutes)</Text>
          <View style={styles.inputWrap}>
            <Icon name="timer-outline" size={18} color={colors.textTertiary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={durationMinutes}
              onChangeText={setDurationMinutes}
              placeholder="Optional"
              placeholderTextColor={colors.textTertiary}
              keyboardType="numeric"
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.btnDisabled]}
          onPress={handleSave}
          disabled={saving}>
          <Text style={styles.saveBtnText}>{saving ? 'Creating…' : 'Create Record'}</Text>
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
  chipList: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  chip: {
    paddingHorizontal: spacing.lg, paddingVertical: 8,
    borderRadius: borderRadius.full, backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
  },
  chipSel: {backgroundColor: colors.primary, borderColor: colors.primary},
  chipText: {fontSize: 13, fontWeight: '500', color: colors.textSecondary},
  chipTextSel: {color: colors.textInverse},
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: borderRadius.md,
    borderWidth: 1, borderColor: colors.border, ...shadows.sm,
  },
  inputIcon: {paddingLeft: spacing.md},
  input: {flex: 1, padding: spacing.md, fontSize: 15, color: colors.textPrimary},
  hint: {...typography.caption, fontStyle: 'italic'},
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: borderRadius.md,
    padding: spacing.lg, alignItems: 'center', marginTop: spacing.lg, ...shadows.md,
  },
  saveBtnText: {color: colors.textInverse, fontSize: 16, fontWeight: '600'},
  btnDisabled: {opacity: 0.6},
});

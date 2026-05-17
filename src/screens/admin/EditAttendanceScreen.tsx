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
import {updateAttendanceRecord, deleteAttendanceRecord, getAllUsers, getAllLocations} from '../../services/firestore.service';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';
import type {AttendanceDoc, AttendanceStatus, UserDoc, LocationDoc} from '../../types';
import {format} from 'date-fns';

const STATUSES: {key: AttendanceStatus; label: string; color: string; bg: string}[] = [
  {key: 'present',  label: 'Present',  color: colors.success,     bg: colors.successLight},
  {key: 'partial',  label: 'Partial',  color: colors.warning,     bg: colors.warningLight},
  {key: 'tracking', label: 'Tracking', color: colors.warning,     bg: colors.warningLight},
  {key: 'ignored',  label: 'Ignored',  color: colors.textTertiary, bg: colors.surfaceSecondary},
];

export function EditAttendanceScreen({route, navigation}: {route: any; navigation: any}) {
  const record: AttendanceDoc = route.params.record;

  const [status, setStatus] = useState<AttendanceStatus>(record.status);
  const [durationMinutes, setDurationMinutes] = useState(record.durationMinutes?.toString() ?? '');
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [locations, setLocations] = useState<LocationDoc[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAllUsers().then(setUsers).catch(() => {});
    getAllLocations().then(setLocations).catch(() => {});
  }, []);

  const userName = users.find(u => u.uid === record.userId)?.name ?? '—';
  const locationName = locations.find(l => l.locationId === record.locationId)?.name ?? '—';
  const checkIn = record.checkInTime?.toDate?.();
  const checkOut = record.checkOutTime?.toDate?.();

  async function handleSave() {
    setSaving(true);
    try {
      const dur = durationMinutes ? parseFloat(durationMinutes) : null;
      await updateAttendanceRecord(record.attendanceId, {status, durationMinutes: dur ?? undefined});
      navigation.goBack();
    } catch {
      Alert.alert('Error', 'Failed to update record.');
    } finally {
      setSaving(false);
    }
  }

  function handleDelete() {
    Alert.alert('Delete Record', 'Permanently delete this record?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await deleteAttendanceRecord(record.attendanceId);
            navigation.goBack();
          } catch {
            Alert.alert('Error', 'Failed to delete record.');
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
<ScrollView contentContainerStyle={styles.scroll}>

        {/* Info summary */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>User</Text>
            <Text style={styles.infoValue}>{userName}</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Location</Text>
            <Text style={styles.infoValue}>{locationName}</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Check in</Text>
            <Text style={styles.infoValue}>{checkIn ? format(checkIn, 'MMM d, yyyy · h:mm a') : '—'}</Text>
          </View>
          {checkOut && (
            <>
              <View style={styles.infoDivider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Check out</Text>
                <Text style={styles.infoValue}>{format(checkOut, 'MMM d, yyyy · h:mm a')}</Text>
              </View>
            </>
          )}
        </View>

        {/* Status */}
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

        {/* Duration */}
        <View style={styles.field}>
          <Text style={styles.label}>Duration (minutes)</Text>
          <View style={styles.inputWrap}>
            <Icon name="timer-outline" size={18} color={colors.textTertiary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={durationMinutes}
              onChangeText={setDurationMinutes}
              placeholder="e.g. 480"
              placeholderTextColor={colors.textTertiary}
              keyboardType="numeric"
            />
          </View>
        </View>

        <TouchableOpacity style={[styles.saveBtn, saving && styles.btnDisabled]} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Update Record'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Icon name="trash-can-outline" size={16} color={colors.error} />
          <Text style={styles.deleteBtnText}>Delete Record</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  scroll: {padding: spacing.xl, paddingBottom: 60},
  infoCard: {
    backgroundColor: colors.surface, borderRadius: borderRadius.lg,
    padding: spacing.lg, marginBottom: spacing.xxl, ...shadows.sm,
  },
  infoRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm},
  infoDivider: {height: 1, backgroundColor: colors.border},
  infoLabel: {...typography.caption},
  infoValue: {...typography.bodyBold, textAlign: 'right', flex: 1, marginLeft: spacing.md},
  field: {marginBottom: spacing.xl},
  label: {...typography.label, marginBottom: spacing.md},
  chipList: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  chip: {
    paddingHorizontal: spacing.lg, paddingVertical: 8,
    borderRadius: borderRadius.full, borderWidth: 1,
  },
  chipText: {fontSize: 13, fontWeight: '500'},
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: borderRadius.md,
    borderWidth: 1, borderColor: colors.border, ...shadows.sm,
  },
  inputIcon: {paddingLeft: spacing.md},
  input: {flex: 1, padding: spacing.md, fontSize: 15, color: colors.textPrimary},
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

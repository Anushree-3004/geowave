import React, {useState} from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {createLocation, updateLocation} from '../../services/firestore.service';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';
import type {LocationDoc, UserRole} from '../../types';

export function AddEditLocationScreen({route, navigation}: {route: any; navigation: any}) {
  const existing: LocationDoc | undefined = route.params?.location;
  const isEdit = !!existing;

  const [name, setName] = useState(existing?.name ?? '');
  const [lat, setLat] = useState(existing?.lat?.toString() ?? '');
  const [lng, setLng] = useState(existing?.lng?.toString() ?? '');
  const [radius, setRadius] = useState(existing?.radius?.toString() ?? '200');
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!name.trim() || !lat.trim() || !lng.trim() || !radius.trim()) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);
    const radiusNum = parseInt(radius, 10);

    if (isNaN(latNum) || latNum < -90 || latNum > 90) {
      Alert.alert('Invalid', 'Latitude must be between -90 and 90.');
      return;
    }
    if (isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      Alert.alert('Invalid', 'Longitude must be between -180 and 180.');
      return;
    }
    if (isNaN(radiusNum) || radiusNum < 100) {
      Alert.alert('Invalid', 'Radius must be at least 100 meters.');
      return;
    }

    setSaving(true);
    try {
      if (isEdit && existing) {
        await updateLocation(existing.locationId, {name: name.trim(), lat: latNum, lng: lngNum, radius: radiusNum, isActive});
      } else {
        await createLocation({
          name: name.trim(), lat: latNum, lng: lngNum, radius: radiusNum, isActive,
          allowedRoles: ['admin', 'leader', 'user'] as UserRole[],
        });
      }
      navigation.goBack();
    } catch {
      Alert.alert('Error', 'Failed to save location.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
<ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        <View style={styles.field}>
          <Text style={styles.label}>Name</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Main Office"
              placeholderTextColor={colors.textTertiary}
            />
          </View>
        </View>

        <View style={styles.coordRow}>
          <View style={[styles.field, {flex: 1}]}>
            <Text style={styles.label}>Latitude</Text>
            <View style={styles.inputWrap}>
              <TextInput
                style={styles.input}
                value={lat}
                onChangeText={setLat}
                placeholder="12.9716"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
              />
            </View>
          </View>
          <View style={[styles.field, {flex: 1}]}>
            <Text style={styles.label}>Longitude</Text>
            <View style={styles.inputWrap}>
              <TextInput
                style={styles.input}
                value={lng}
                onChangeText={setLng}
                placeholder="77.5946"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Radius (meters)</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              value={radius}
              onChangeText={setRadius}
              placeholder="200"
              placeholderTextColor={colors.textTertiary}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>Active</Text>
            <Text style={styles.switchCaption}>
              {isActive ? 'Accepting check-ins' : 'Disabled'}
            </Text>
          </View>
          <Switch
            value={isActive}
            onValueChange={setIsActive}
            trackColor={{false: colors.border, true: colors.successLight}}
            thumbColor={isActive ? colors.success : colors.textTertiary}
          />
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.saveBtn, saving && styles.btnDisabled]} onPress={handleSave} disabled={saving}>
            <Text style={styles.saveBtnText}>{saving ? 'Saving…' : isEdit ? 'Update' : 'Create'}</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  scroll: {padding: spacing.xl, paddingBottom: 60},
  field: {marginBottom: spacing.xl},
  label: {...typography.label, marginBottom: spacing.sm},
  inputWrap: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md,
    borderWidth: 1, borderColor: colors.border, ...shadows.sm,
  },
  input: {padding: spacing.md, fontSize: 15, color: colors.textPrimary},
  coordRow: {flexDirection: 'row', gap: spacing.md},
  switchRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.surface, borderRadius: borderRadius.md,
    padding: spacing.lg, marginBottom: spacing.xxl, ...shadows.sm,
  },
  switchLabel: {...typography.bodyBold},
  switchCaption: {...typography.caption, marginTop: 2},
  btnRow: {flexDirection: 'row', gap: spacing.md},
  cancelBtn: {
    flex: 1, padding: spacing.lg, alignItems: 'center',
    borderRadius: borderRadius.md, backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
  },
  cancelBtnText: {...typography.bodyBold, color: colors.textSecondary},
  saveBtn: {
    flex: 2, padding: spacing.lg, alignItems: 'center',
    backgroundColor: colors.primary, borderRadius: borderRadius.md, ...shadows.md,
  },
  saveBtnText: {color: colors.textInverse, fontSize: 16, fontWeight: '600'},
  btnDisabled: {opacity: 0.6},
});

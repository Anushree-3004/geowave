import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {AuthStackParamList} from '../../types/navigation';
import {signUp} from '../../services/auth.service';
import {getAllTeams, getAllUsers, updateTeam} from '../../services/firestore.service';
import type {TeamDoc, UserDoc, UserRole} from '../../types';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';

type Props = {navigation: NativeStackNavigationProp<AuthStackParamList, 'Register'>};

const ROLES: {value: UserRole; label: string}[] = [
  {value: 'user',   label: 'Employee'},
  {value: 'leader', label: 'Leader'},
  {value: 'admin',  label: 'Admin'},
];

export function RegisterScreen({navigation}: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [loading, setLoading] = useState(false);

  const [users, setUsers] = useState<UserDoc[]>([]);
  const [teams, setTeams] = useState<TeamDoc[]>([]);
  const [refsLoading, setRefsLoading] = useState(true);

  const [selectedLeaderId, setSelectedLeaderId] = useState<string | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [u, t] = await Promise.all([getAllUsers(), getAllTeams()]);
        setUsers(u);
        setTeams(t);
      } catch (err) {
        console.warn('[Register] failed to load refs:', err);
      } finally {
        setRefsLoading(false);
      }
    })();
  }, []);

  const leaders = useMemo(() => users.filter(u => u.role === 'leader'), [users]);
  const validLeaderIds = useMemo(() => new Set(users.filter(u => u.role === 'leader').map(u => u.uid)), [users]);
  const unassignedTeams = useMemo(
    () => teams.filter(t => !t.leaderId || !validLeaderIds.has(t.leaderId)),
    [teams, validLeaderIds],
  );

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak password', 'Password must be at least 6 characters.');
      return;
    }

    let teamIdForUser: string | null = null;

    if (role === 'leader') {
      if (!selectedTeamId) { Alert.alert('Required', 'Please select a team to lead.'); return; }
      teamIdForUser = selectedTeamId;
    } else if (role === 'user') {
      if (!selectedLeaderId) { Alert.alert('Required', 'Please select a leader.'); return; }
      const leader = users.find(u => u.uid === selectedLeaderId);
      if (!leader?.teamId) { Alert.alert('Error', 'Selected leader is not assigned to a team yet.'); return; }
      teamIdForUser = leader.teamId;
    }

    setLoading(true);
    try {
      const {uid} = await signUp(email.trim(), password, name.trim(), role, teamIdForUser);
      if (role === 'leader' && selectedTeamId) {
        await updateTeam(selectedTeamId, {leaderId: uid});
      } else if (role === 'user' && teamIdForUser) {
        const team = teams.find(t => t.teamId === teamIdForUser);
        const nextMembers = Array.from(new Set([...(team?.memberIds ?? []), uid]));
        await updateTeam(teamIdForUser, {memberIds: nextMembers});
      }
    } catch (err: any) {
      Alert.alert('Registration failed', err.message ?? 'An error occurred.');
    } finally {
      setLoading(false);
    }
  }

  function renderPicker() {
    if (role === 'admin') return null;
    if (refsLoading) return <ActivityIndicator size="small" color={colors.textTertiary} style={{marginBottom: spacing.lg}} />;

    if (role === 'leader') {
      if (unassignedTeams.length === 0) {
        return <Text style={styles.hint}>No unassigned teams. Ask an admin to create one.</Text>;
      }
      return (
        <View style={styles.pickerField}>
          <Text style={styles.label}>Select Team</Text>
          <View style={styles.chipList}>
            {unassignedTeams.map(t => {
              const sel = selectedTeamId === t.teamId;
              return (
                <TouchableOpacity key={t.teamId} style={[styles.chip, sel && styles.chipSel]} onPress={() => setSelectedTeamId(t.teamId)}>
                  <Text style={[styles.chipText, sel && styles.chipTextSel]}>{t.teamName}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      );
    }

    if (leaders.length === 0) {
      return <Text style={styles.hint}>No leaders available. Ask an admin to onboard one first.</Text>;
    }
    return (
      <View style={styles.pickerField}>
        <Text style={styles.label}>Select Leader</Text>
        <View style={styles.chipList}>
          {leaders.map(l => {
            const sel = selectedLeaderId === l.uid;
            const team = teams.find(t => t.teamId === l.teamId);
            return (
              <TouchableOpacity key={l.uid} style={[styles.chip, sel && styles.chipSel]} onPress={() => setSelectedLeaderId(l.uid)}>
                <Text style={[styles.chipText, sel && styles.chipTextSel]}>
                  {l.name}{team ? ` · ${team.teamName}` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          <View style={styles.brand}>
            <View style={styles.logoCircle}>
              <Icon name="map-marker-check" size={28} color={colors.primary} />
            </View>
            <Text style={styles.appName}>Create Account</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="Full name" placeholderTextColor={colors.textTertiary} value={name} onChangeText={setName} />
            </View>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="Email" placeholderTextColor={colors.textTertiary} autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
            </View>
            <View style={styles.inputWrap}>
              <TextInput style={styles.input} placeholder="Password" placeholderTextColor={colors.textTertiary} secureTextEntry value={password} onChangeText={setPassword} />
            </View>

            <Text style={styles.label}>Role</Text>
            <View style={styles.chipList}>
              {ROLES.map(r => {
                const sel = role === r.value;
                return (
                  <TouchableOpacity key={r.value} style={[styles.chip, sel && styles.chipSel]}
                    onPress={() => { setRole(r.value); setSelectedLeaderId(null); setSelectedTeamId(null); }}>
                    <Text style={[styles.chipText, sel && styles.chipTextSel]}>{r.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {renderPicker()}

            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              onPress={handleRegister}
              activeOpacity={0.8}
              disabled={loading}>
              <Text style={styles.primaryBtnText}>{loading ? 'Creating account…' : 'Register'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.link} onPress={() => navigation.goBack()}>
            <Text style={styles.linkText}>
              Already have an account? <Text style={styles.linkBold}>Sign in</Text>
            </Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.background},
  flex: {flex: 1},
  scroll: {flexGrow: 1, justifyContent: 'center', padding: spacing.xxl},
  brand: {alignItems: 'center', marginBottom: spacing.xxl},
  logoCircle: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md,
  },
  appName: {fontSize: 22, fontWeight: '700', color: colors.textPrimary},
  card: {backgroundColor: colors.surface, borderRadius: borderRadius.xl, padding: spacing.xl, ...shadows.md, marginBottom: spacing.xxl},
  inputWrap: {
    backgroundColor: colors.background, borderRadius: borderRadius.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  input: {padding: spacing.md, fontSize: 15, color: colors.textPrimary},
  label: {...typography.label, marginBottom: spacing.sm, marginTop: spacing.xs},
  chipList: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg},
  chip: {
    paddingHorizontal: spacing.lg, paddingVertical: 8,
    borderRadius: borderRadius.full, backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
  },
  chipSel: {backgroundColor: colors.primary, borderColor: colors.primary},
  chipText: {fontSize: 13, fontWeight: '500', color: colors.textSecondary},
  chipTextSel: {color: colors.textInverse},
  pickerField: {marginBottom: spacing.lg},
  hint: {...typography.caption, fontStyle: 'italic', marginBottom: spacing.lg},
  primaryBtn: {
    backgroundColor: colors.primary, borderRadius: borderRadius.md,
    padding: spacing.md, alignItems: 'center', marginTop: spacing.xs,
  },
  primaryBtnText: {color: colors.textInverse, fontSize: 15, fontWeight: '600'},
  btnDisabled: {opacity: 0.5},
  link: {alignItems: 'center'},
  linkText: {...typography.body},
  linkBold: {color: colors.primary, fontWeight: '600'},
});

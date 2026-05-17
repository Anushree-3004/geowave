import React, {useState} from 'react';
import {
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
import {signIn} from '../../services/auth.service';
import {colors, spacing, borderRadius, typography, shadows} from '../../config/theme';

type Props = {navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'>};

export function LoginScreen({navigation}: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (err: any) {
      Alert.alert('Login failed', err.message ?? 'An error occurred.');
    } finally {
      setLoading(false);
    }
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
            <Text style={styles.appName}>GeoTrack</Text>
            <Text style={styles.tagline}>Attendance made automatic</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sign in</Text>

            <View style={styles.inputWrap}>
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={colors.textTertiary}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </View>
            <View style={styles.inputWrap}>
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={colors.textTertiary}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              onPress={handleLogin}
              activeOpacity={0.8}
              disabled={loading}>
              <Text style={styles.primaryBtnText}>{loading ? 'Signing in…' : 'Sign In'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.link} onPress={() => navigation.navigate('Register')}>
            <Text style={styles.linkText}>
              New here? <Text style={styles.linkBold}>Create an account</Text>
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
  brand: {alignItems: 'center', marginBottom: spacing.xxxl},
  logoCircle: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.md,
  },
  appName: {fontSize: 26, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.5},
  tagline: {...typography.body, marginTop: spacing.xs},
  card: {
    backgroundColor: colors.surface, borderRadius: borderRadius.xl,
    padding: spacing.xl, ...shadows.md, marginBottom: spacing.xxl,
  },
  cardTitle: {fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginBottom: spacing.xl},
  inputWrap: {
    backgroundColor: colors.background, borderRadius: borderRadius.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  input: {padding: spacing.md, fontSize: 15, color: colors.textPrimary},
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

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pedometer } from 'expo-sensors';
import ApiService from '../../src/services/apiService';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

const STEP_GOAL = 10_000;

const QUOTES = [
  'Push yourself because no one else is going to do it for you.',
  'The body achieves what the mind believes.',
  'It never gets easier. You just get stronger.',
  'Wake up. Work out. Be better.',
  'Your only limit is you.',
  'Train insane or remain the same.',
  'Success starts with self-discipline.',
];

interface User { id: number; name: string; email: string; role: string; }
interface AttendanceStatus {
  today_status: 'present' | 'absent';
  total_visits: number;
  current_streak: number;
  last_checkin: string | null;
}
interface Subscription {
  plan_name: string; price: number;
  days_total: number; days_remaining: number; is_active: boolean;
}
interface LeaderEntry { user_id: number; name: string; points: number; rank: number; }

// ─── Circular ring progress ───────────────────────────────────────────────────
function RingProgress({ size, stroke, progress, color, trackColor, children }: {
  size: number; stroke: number; progress: number; color: string; trackColor?: string; children?: React.ReactNode;
}) {
  const deg = Math.round(progress * 360);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: stroke, borderColor: trackColor ?? 'rgba(255,255,255,0.15)' }} />
      {deg > 0 && (
        <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: 0, top: 0, width: size / 2, height: size, overflow: 'hidden' }}>
            <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: stroke, borderColor: color, transform: [{ rotate: `${Math.min(deg, 180) - 180}deg` }] }} />
          </View>
          {deg > 180 && (
            <View style={{ position: 'absolute', right: 0, top: 0, width: size / 2, height: size, overflow: 'hidden' }}>
              <View style={{ position: 'absolute', right: 0, width: size, height: size, borderRadius: size / 2, borderWidth: stroke, borderColor: color, transform: [{ rotate: `${deg - 360}deg` }] }} />
            </View>
          )}
        </View>
      )}
      {children}
    </View>
  );
}

// ─── Leaderboard avatar ───────────────────────────────────────────────────────
function AvatarCircle({ name, size, elevated, cardBg }: { name: string; size: number; elevated?: boolean; cardBg: string }) {
  const palette = ['#4285F4', '#EA4335', '#FBBC05', '#34A853', '#FF6D00', '#7B1FA2'];
  const bg = palette[(name?.charCodeAt(0) || 0) % palette.length];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: cardBg, marginBottom: elevated ? 16 : 0 }}>
      <Text style={{ color: 'white', fontWeight: 'bold', fontSize: size * 0.38 }}>
        {name?.charAt(0)?.toUpperCase() ?? '?'}
      </Text>
    </View>
  );
}

// ─── Styles factory ───────────────────────────────────────────────────────────
const makeStyles = (C: ThemeColors) => StyleSheet.create({
  container:   { flex: 1, backgroundColor: C.pageBg },
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.pageBg },

  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  avatarCircle: { width: 58, height: 58, borderRadius: 29, backgroundColor: C.darkCard, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 5 },
  avatarImage:  { width: 58, height: 58, borderRadius: 29 },
  avatarInner:  { width: 58, height: 58, borderRadius: 29, justifyContent: 'center', alignItems: 'center' },
  avatarLetter: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  helloText:    { fontSize: 22, fontWeight: '700', color: C.textPrimary },
  bellBtn:      { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },

  stepsCard:    { backgroundColor: C.surface, borderRadius: 20, marginHorizontal: 16, marginBottom: 14, paddingHorizontal: 20, paddingVertical: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3 },
  stepsRow:     { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  stepsIcon:    { width: 44, height: 44, borderRadius: 22, backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center' },
  stepsCount:   { fontSize: 26, fontWeight: '800', color: C.textPrimary },
  stepsGoal:    { fontSize: 13, color: C.textLight, fontWeight: '500' },
  stepsLabel:   { fontSize: 13, color: C.textSecondary, marginTop: 2 },
  stepsPct:     { fontSize: 15, fontWeight: '700', color: C.primary },
  stepsTrack:   { height: 7, backgroundColor: C.border, borderRadius: 4, overflow: 'hidden' },
  stepsFill:    { height: '100%', backgroundColor: C.primary, borderRadius: 4 },
  stepsUnavail: { fontSize: 11, color: C.textLight, marginTop: 8, textAlign: 'center' },

  darkCard:      { backgroundColor: C.darkCard, borderRadius: 20, marginHorizontal: 16, marginBottom: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 6 },
  cardTitle:     { color: C.textPrimary, fontSize: 18, fontWeight: '700', marginBottom: 14 },

  attendanceTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  attendanceDate:{ color: C.textPrimary, fontSize: 16, fontWeight: '700' },
  attendanceSub: { color: C.textSecondary, fontSize: 13, marginTop: 3 },
  playBtn:       { width: 34, height: 34, borderRadius: 17, backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center', marginTop: 2 },
  progressTrack: { height: 5, backgroundColor: C.border, borderRadius: 3, marginBottom: 14 },
  progressFill:  { height: '100%', backgroundColor: C.primary, borderRadius: 3 },
  statsRow:      { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  statItem:      { alignItems: 'flex-start' },
  statNum:       { color: C.textPrimary, fontSize: 22, fontWeight: '800' },
  statLbl:       { color: C.textSecondary, fontSize: 12, marginTop: 1 },
  quoteText:     { color: C.textLight, fontSize: 12, fontStyle: 'italic', lineHeight: 18 },

  podiumRow:  { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginBottom: 16 },
  podiumItem: { alignItems: 'center', flex: 1 },
  podiumName: { color: C.textPrimary, fontSize: 12, fontWeight: '600', marginTop: 6, textAlign: 'center' },
  podiumPts:  { color: C.primary, fontSize: 11, marginTop: 2 },
  viewAllBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingTop: 4 },
  viewAllText:{ color: C.primary, fontSize: 13, fontWeight: '600', marginRight: 4 },

  subHeader:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  activeBadge:     { backgroundColor: C.primary, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5 },
  activeBadgeText: { color: 'white', fontSize: 12, fontWeight: '700' },
  subBody:         { flexDirection: 'row', alignItems: 'center' },
  subPlan:         { color: C.textPrimary, fontSize: 18, fontWeight: '800', marginBottom: 5 },
  subDetails:      { color: C.textSecondary, fontSize: 14, marginBottom: 4 },
  subRemaining:    { color: C.textLight, fontSize: 12 },
  subPrompt:       { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(29,185,84,0.12)', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: 'rgba(29,185,84,0.3)' },
  subPromptText:   { color: C.primary, flex: 1, fontSize: 14, fontWeight: '500' },
});

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { colors, profileImage } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [user, setUser]             = useState<User | null>(null);
  const [attendance, setAttendance] = useState<AttendanceStatus | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [leaders, setLeaders]       = useState<LeaderEntry[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [steps, setSteps]           = useState(0);
  const [pedometerAvailable, setPedometerAvailable] = useState<boolean | null>(null);
  const bellAnim = useRef(new Animated.Value(0)).current;
  const router   = useRouter();
  const quote    = QUOTES[new Date().getDay() % QUOTES.length];

  // ── Pedometer ────────────────────────────────────────────────────────────────
  useEffect(() => {
    let sub: { remove: () => void } | null = null;
    const start = async () => {
      try {
        const available = await Pedometer.isAvailableAsync();
        if (!available) { setPedometerAvailable(false); return; }
        const { status } = await Pedometer.requestPermissionsAsync();
        if (status !== 'granted') { setPedometerAvailable(false); return; }
        setPedometerAvailable(true);
        const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
        const { steps: todaySteps } = await Pedometer.getStepCountAsync(midnight, new Date());
        setSteps(todaySteps);
        sub = Pedometer.watchStepCount(async () => {
          const s = new Date(); s.setHours(0, 0, 0, 0);
          try { const r = await Pedometer.getStepCountAsync(s, new Date()); setSteps(r.steps); } catch {}
        });
      } catch { setPedometerAvailable(false); }
    };
    start();
    return () => { sub?.remove(); };
  }, []);

  // ── Data fetch ───────────────────────────────────────────────────────────────
  const fetchData = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true); else setLoading(true);
      const [u, s, sub, lb] = await Promise.allSettled([
        ApiService.getCurrentUser(),
        ApiService.getMyAttendanceStatus(),
        ApiService.getMyActiveSubscription(),
        ApiService.getLeaderboard(5),
      ]);
      if (u.status   === 'fulfilled') setUser(u.value as User);
      if (s.status   === 'fulfilled') setAttendance(s.value as AttendanceStatus);
      if (sub.status === 'fulfilled') setSubscription(sub.value as Subscription);
      if (lb.status  === 'fulfilled') {
        const v = lb.value as any;
        setLeaders(Array.isArray(v) ? v.slice(0, 3) : (v?.leaderboard ?? []).slice(0, 3));
      }
    } catch (e: any) {
      if (e.message?.includes('Invalid credentials')) router.replace('/');
    } finally { setLoading(false); setRefreshing(false); }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchData(); }, []);

  const ringBell = () => {
    Animated.sequence([
      Animated.timing(bellAnim, { toValue: 1,  duration: 100, useNativeDriver: true }),
      Animated.timing(bellAnim, { toValue: -1, duration: 100, useNativeDriver: true }),
      Animated.timing(bellAnim, { toValue: 1,  duration: 100, useNativeDriver: true }),
      Animated.timing(bellAnim, { toValue: 0,  duration: 100, useNativeDriver: true }),
    ]).start();
  };

  const getCurrentDate = () => new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const firstName   = user?.name?.split(' ')[0] ?? 'User';
  const streak      = attendance?.current_streak ?? 0;
  const visits      = attendance?.total_visits ?? 0;
  const subProgress = subscription ? (subscription.days_total - subscription.days_remaining) / subscription.days_total : 0;
  const podium: (LeaderEntry | undefined)[] = [leaders[1], leaders[0], leaders[2]];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchData(true)} tintColor={colors.primary} colors={[colors.primary]} />}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.avatarCircle} onPress={() => router.push('/(tabs)/profile')}>
            {profileImage
              ? <Image source={{ uri: profileImage }} style={styles.avatarImage} />
              : <View style={styles.avatarInner}><Text style={styles.avatarLetter}>{user?.name?.charAt(0)?.toUpperCase() ?? 'U'}</Text></View>
            }
          </TouchableOpacity>

          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.helloText}>Hello, {firstName}</Text>
          </View>

          <TouchableOpacity onPress={ringBell} style={styles.bellBtn}>
            <Animated.View style={{ transform: [{ rotate: bellAnim.interpolate({ inputRange: [-1, 1], outputRange: ['-20deg', '20deg'] }) }] }}>
              <Ionicons name="notifications-outline" size={26} color={colors.textPrimary} />
            </Animated.View>
          </TouchableOpacity>
        </View>

        {/* ── Steps ── */}
        <View style={styles.stepsCard}>
          <View style={styles.stepsRow}>
            <View style={styles.stepsIcon}>
              <Ionicons name="footsteps" size={22} color="white" />
            </View>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                <Text style={styles.stepsCount}>{pedometerAvailable === false ? '—' : steps.toLocaleString()}</Text>
                <Text style={styles.stepsGoal}>/ {STEP_GOAL.toLocaleString()}</Text>
              </View>
              <Text style={styles.stepsLabel}>Steps walked today</Text>
            </View>
            <Text style={styles.stepsPct}>
              {pedometerAvailable !== false ? `${Math.min(Math.round((steps / STEP_GOAL) * 100), 100)}%` : ''}
            </Text>
          </View>
          <View style={styles.stepsTrack}>
            <View style={[styles.stepsFill, { width: `${Math.min((steps / STEP_GOAL) * 100, 100)}%` }]} />
          </View>
          {pedometerAvailable === false && <Text style={styles.stepsUnavail}>Step counter unavailable on this device</Text>}
        </View>

        {/* ── Attendance Card ── */}
        <View style={styles.darkCard}>
          <View style={styles.attendanceTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.attendanceDate}>{getCurrentDate()}</Text>
              <Text style={styles.attendanceSub}>(My Attendance)</Text>
            </View>
            <TouchableOpacity style={styles.playBtn} onPress={() => router.push('/(tabs)/check-in')}>
              <Ionicons name="play" size={16} color="white" />
            </TouchableOpacity>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.min((visits / Math.max(visits + 10, 30)) * 100, 100)}%` }]} />
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNum}>{visits}</Text>
              <Text style={styles.statLbl}>Days</Text>
            </View>
            <View style={[styles.statItem, { marginLeft: 24 }]}>
              <Text style={styles.statNum}>{streak}</Text>
              <Text style={styles.statLbl}>Streaks</Text>
            </View>
          </View>
          <Text style={styles.quoteText}>{`"${quote}"`}</Text>
        </View>

        {/* ── Monthly Leaderboard ── */}
        <View style={styles.darkCard}>
          <Text style={styles.cardTitle}>Monthly Leaderboard</Text>
          <View style={styles.podiumRow}>
            {podium.map((entry, i) => (
              <View key={i} style={styles.podiumItem}>
                {entry ? (
                  <>
                    <AvatarCircle name={entry.name} size={i === 1 ? 76 : 64} elevated={i === 1} cardBg={colors.darkCard} />
                    <Text style={styles.podiumName} numberOfLines={1}>{entry.name.split(' ')[0]}</Text>
                    <Text style={styles.podiumPts}>{entry.points} pts</Text>
                  </>
                ) : (
                  <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.border }} />
                )}
              </View>
            ))}
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/leaderboard')} style={styles.viewAllBtn}>
            <Text style={styles.viewAllText}>View Full Leaderboard</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* ── Subscription Card ── */}
        <View style={styles.darkCard}>
          <View style={styles.subHeader}>
            <Text style={styles.cardTitle}>My Subscription</Text>
            <View style={[styles.activeBadge, !subscription?.is_active && { backgroundColor: '#555' }]}>
              <Text style={styles.activeBadgeText}>{subscription?.is_active ? 'Active' : 'Inactive'}</Text>
            </View>
          </View>
          {subscription ? (
            <View style={styles.subBody}>
              <RingProgress size={90} stroke={8} progress={subProgress} color={colors.primary} trackColor={colors.border}>
                <View style={{ alignItems: 'center' }}>
                  <Text style={{ color: colors.textPrimary, fontWeight: 'bold', fontSize: 16 }}>{subscription.days_remaining}</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 10 }}>Days</Text>
                </View>
              </RingProgress>
              <View style={{ marginLeft: 20, flex: 1, justifyContent: 'center' }}>
                <Text style={styles.subPlan}>{subscription.plan_name?.toUpperCase()}</Text>
                <Text style={styles.subDetails}>
                  <Text style={{ color: colors.primary, fontWeight: '600' }}>{subscription.days_total} Days</Text>
                  {subscription.price ? `  (Rs. ${subscription.price.toLocaleString()})` : ''}
                </Text>
                <Text style={styles.subRemaining}>{subscription.days_remaining} days remaining</Text>
              </View>
            </View>
          ) : (
            <TouchableOpacity style={styles.subPrompt} onPress={() => router.push('/(tabs)/subscriptions')}>
              <Ionicons name="card-outline" size={20} color={colors.primary} />
              <Text style={styles.subPromptText}>Get a subscription</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import ApiService from '../../src/services/apiService';

// Shape returned by GET /leaderboard
interface LeaderboardEntry {
  rank: number;
  user_id: number;
  name: string;
  points: number;
  total_visits: number;
  current_streak: number;
}

const makeStyles = (C: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  scrollView: { flex: 1 },
  centeredContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 },
  loadingText: { ...Typography.body, color: C.textSecondary, marginTop: Spacing.md },

  // Header
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  headerTitle: { ...Typography.h1, color: C.textPrimary, marginBottom: Spacing.xs },
  headerSubtitle: { ...Typography.body, color: C.textSecondary },

  // Empty
  emptyContainer: { alignItems: 'center', paddingVertical: Spacing.xl * 3 },
  emptyText: { ...Typography.h3, color: C.textPrimary, marginTop: Spacing.lg },
  emptySubText: { ...Typography.body, color: C.textSecondary, marginTop: Spacing.sm },

  // Podium
  podiumWrapper: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
    height: 180,
  },
  podiumItem: {
    alignItems: 'center',
    marginHorizontal: Spacing.md,
    width: 80,
    marginTop: Spacing.xl,
  },
  podiumCentre: { marginTop: 0 },
  podiumMedal: {
    width: 28, height: 28, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  podiumAvatar: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: C.primary,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  podiumAvatarLarge: { width: 60, height: 60, borderRadius: 30 },
  podiumName: { ...Typography.label, color: C.textPrimary, textAlign: 'center' },
  podiumPoints: { ...Typography.bodySmall, color: C.textSecondary, fontWeight: 'bold', textAlign: 'center' },

  avatarText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  avatarTextLarge: { fontSize: 20 },

  // List
  listSection: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl },
  sectionTitle: { ...Typography.h3, color: C.textPrimary, marginBottom: Spacing.lg },

  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.sm,
    borderWidth: 1,
    borderColor: C.border,
  },
  listItemMe: {
    backgroundColor: C.primaryLight,
    borderColor: C.primary,
    borderWidth: 2,
  },

  rankBox: { width: 40, alignItems: 'center' },
  rankText: { ...Typography.h4, color: C.textSecondary, fontWeight: 'bold' },
  rankTextMe: { color: C.primary },

  itemAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: C.textSecondary,
    justifyContent: 'center', alignItems: 'center',
    marginLeft: Spacing.md, marginRight: Spacing.md,
  },

  itemDetails: { flex: 1 },
  itemName: { ...Typography.label, color: C.textPrimary, marginBottom: 2 },
  itemNameMe: { color: C.primary },
  itemStreak: { ...Typography.bodySmall, color: C.textSecondary },

  pointsBox: { alignItems: 'flex-end' },
  pointsText: { ...Typography.h4, color: C.textPrimary, fontWeight: 'bold' },
  pointsLabel: { ...Typography.caption, color: C.textSecondary },
});

export default function LeaderboardScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const podiumConfig = [
    { bg: '#C0C0C0', icon: 'medal', label: '2nd' },
    { bg: colors.primary, icon: 'trophy', label: '1st' },
    { bg: '#CD7F32', icon: 'medal', label: '3rd' },
  ];

  const fetchData = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [user, data] = await Promise.all([
        ApiService.getCurrentUser(),
        ApiService.getLeaderboard(20) as Promise<LeaderboardEntry[]>,
      ]);

      setCurrentUser(user);
      setLeaderboard(data);
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = () => fetchData(true);

  const renderPodiumCard = (entry: LeaderboardEntry, configIndex: number) => {
    const { bg, icon } = podiumConfig[configIndex];
    const isCentre = configIndex === 1;

    return (
      <View key={entry.user_id} style={[styles.podiumItem, isCentre && styles.podiumCentre]}>
        <View style={[styles.podiumMedal, { backgroundColor: bg }]}>
          <Ionicons name={icon as any} size={18} color="white" />
        </View>
        <View style={[styles.podiumAvatar, isCentre && styles.podiumAvatarLarge, { backgroundColor: bg }]}>
          <Text style={[styles.avatarText, isCentre && styles.avatarTextLarge]}>
            {entry.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.podiumName} numberOfLines={1}>{entry.name.split(' ')[0]}</Text>
        <Text style={styles.podiumPoints}>{entry.points} pts</Text>
      </View>
    );
  };

  const renderListItem = (entry: LeaderboardEntry) => {
    const isMe = currentUser && entry.user_id === currentUser.id;

    return (
      <View key={entry.user_id} style={[styles.listItem, isMe && styles.listItemMe]}>
        {/* Rank */}
        <View style={styles.rankBox}>
          <Text style={[styles.rankText, isMe && styles.rankTextMe]}>#{entry.rank}</Text>
        </View>

        {/* Avatar + name */}
        <View style={[styles.itemAvatar, isMe && { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>{entry.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.itemDetails}>
          <Text style={[styles.itemName, isMe && styles.itemNameMe]}>
            {entry.name}{isMe ? ' (You)' : ''}
          </Text>
          <Text style={styles.itemStreak}>{entry.current_streak} day streak · {entry.total_visits} visits</Text>
        </View>

        {/* Points */}
        <View style={styles.pointsBox}>
          <Text style={[styles.pointsText, isMe && styles.itemNameMe]}>{entry.points}</Text>
          <Text style={styles.pointsLabel}>pts</Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centeredContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading leaderboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Split into podium (top 3) and rest
  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);
  // Podium order: 2nd, 1st, 3rd (visually)
  const podiumOrder = top3.length === 3
    ? [top3[1], top3[0], top3[2]]
    : [];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Leaderboard</Text>
          <Text style={styles.headerSubtitle}>Top members ranked by check-in points</Text>
        </View>

        {/* Empty state */}
        {leaderboard.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="trophy-outline" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyText}>No rankings yet.</Text>
            <Text style={styles.emptySubText}>Start checking in to earn points!</Text>
          </View>
        )}

        {/* Podium (top 3) */}
        {podiumOrder.length === 3 && (
          <View style={styles.podiumWrapper}>
            {podiumOrder.map((entry, idx) => renderPodiumCard(entry, idx))}
          </View>
        )}

        {/* Rest of the list */}
        {rest.length > 0 && (
          <View style={styles.listSection}>
            <Text style={styles.sectionTitle}>All Rankings</Text>
            {rest.map(renderListItem)}
          </View>
        )}

        {/* Show top 3 in list form if podium is missing */}
        {podiumOrder.length < 3 && top3.length > 0 && (
          <View style={styles.listSection}>
            <Text style={styles.sectionTitle}>Rankings</Text>
            {leaderboard.map(renderListItem)}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

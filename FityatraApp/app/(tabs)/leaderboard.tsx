import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import ApiService from '../../src/services/apiService';

interface LeaderboardEntry {
  id: number;
  name: string;
  email: string;
  total_visits: number;
  current_streak: number;
  rank: number;
}

export default function LeaderboardScreen() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<'weekly' | 'monthly' | 'alltime'>('alltime');

  useEffect(() => {
    fetchLeaderboard();
  }, [selectedPeriod]);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      
      const user = await ApiService.getCurrentUser();
      setCurrentUser(user);
      
      // Sample leaderboard data - in real app would call API
      const sampleData: LeaderboardEntry[] = [
        { id: 1, name: 'Alex Johnson', email: 'alex@example.com', total_visits: 45, current_streak: 12, rank: 1 },
        { id: 2, name: 'Sarah Chen', email: 'sarah@example.com', total_visits: 42, current_streak: 8, rank: 2 },
        { id: 3, name: 'Mike Rodriguez', email: 'mike@example.com', total_visits: 38, current_streak: 15, rank: 3 },
        { id: 4, name: user.name, email: user.email, total_visits: 35, current_streak: 5, rank: 4 },
        { id: 5, name: 'Emily Davis', email: 'emily@example.com', total_visits: 32, current_streak: 7, rank: 5 },
        { id: 6, name: 'Chris Wilson', email: 'chris@example.com', total_visits: 28, current_streak: 3, rank: 6 },
      ];
      
      setLeaderboard(sampleData);
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderPodiumPosition = (entry: LeaderboardEntry, position: number) => {
    const podiumColors = {
      1: { bg: Colors.primary, icon: 'trophy' },
      2: { bg: '#C0C0C0', icon: 'medal' },
      3: { bg: '#CD7F32', icon: 'medal' },
    };

    const podiumColor = podiumColors[position as keyof typeof podiumColors];

    return (
      <View style={[styles.podiumPosition, position === 2 && styles.secondPlace]}>
        <View style={[styles.podiumIcon, { backgroundColor: podiumColor.bg }]}>
          <Ionicons name={podiumColor.icon as any} size={20} color="white" />
        </View>
        <View style={styles.podiumAvatar}>
          <Text style={styles.avatarText}>{entry.name.charAt(0)}</Text>
        </View>
        <Text style={styles.podiumName} numberOfLines={1}>
          {entry.name.split(' ')[0]}
        </Text>
        <Text style={styles.podiumScore}>{entry.total_visits}</Text>
      </View>
    );
  };

  const renderLeaderboardItem = (entry: LeaderboardEntry) => {
    const isCurrentUser = currentUser && entry.email === currentUser.email;
    
    return (
      <View 
        key={entry.id} 
        style={[
          styles.leaderboardItem,
          isCurrentUser && styles.currentUserItem
        ]}
      >
        <View style={styles.rankContainer}>
          <Text style={[styles.rankNumber, isCurrentUser && styles.currentUserText]}>
            #{entry.rank}
          </Text>
        </View>
        
        <View style={styles.userInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{entry.name.charAt(0)}</Text>
          </View>
          <View style={styles.userDetails}>
            <Text style={[styles.userName, isCurrentUser && styles.currentUserText]}>
              {entry.name} {isCurrentUser && '(You)'}
            </Text>
            <Text style={styles.userStats}>
              {entry.current_streak} day streak
            </Text>
          </View>
        </View>
        
        <View style={styles.scoreContainer}>
          <Text style={[styles.scoreText, isCurrentUser && styles.currentUserText]}>
            {entry.total_visits}
          </Text>
          <Text style={styles.scoreLabel}>visits</Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading leaderboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const topThree = leaderboard.slice(0, 3);
  const remaining = leaderboard.slice(3);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Leaderboard</Text>
          <Text style={styles.headerSubtitle}>See how you rank among members</Text>
        </View>

        {/* Top 3 Podium */}
        {topThree.length >= 3 && (
          <View style={styles.podiumContainer}>
            <View style={styles.podium}>
              {renderPodiumPosition(topThree[1], 2)}
              {renderPodiumPosition(topThree[0], 1)}
              {renderPodiumPosition(topThree[2], 3)}
            </View>
          </View>
        )}

        {/* Rest of Leaderboard */}
        <View style={styles.leaderboardContainer}>
          <Text style={styles.sectionTitle}>All Rankings</Text>
          {remaining.map((entry) => renderLeaderboardItem(entry))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.md,
  },
  
  // Header
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  headerTitle: {
    ...Typography.h1,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  headerSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  
  // Podium
  podiumContainer: {
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  podium: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    height: 160,
  },
  podiumPosition: {
    alignItems: 'center',
    marginHorizontal: Spacing.md,
    width: 70,
  },
  secondPlace: {
    marginTop: Spacing.lg,
  },
  podiumIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  podiumAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  podiumName: {
    ...Typography.label,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  podiumScore: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  
  // Leaderboard List
  leaderboardContainer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  currentUserItem: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  rankContainer: {
    width: 40,
    alignItems: 'center',
  },
  rankNumber: {
    ...Typography.h4,
    color: Colors.textSecondary,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: Spacing.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  avatarText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    ...Typography.label,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  userStats: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  scoreContainer: {
    alignItems: 'flex-end',
  },
  scoreText: {
    ...Typography.h4,
    color: Colors.textPrimary,
    fontWeight: 'bold',
  },
  scoreLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  currentUserText: {
    color: Colors.primary,
  },
});

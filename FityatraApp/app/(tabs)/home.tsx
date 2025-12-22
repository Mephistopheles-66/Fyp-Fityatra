import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  SafeAreaView, 
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import ApiService from '../../src/services/apiService';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';

const { width } = Dimensions.get('window');

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface AttendanceStatus {
  today_status: 'present' | 'absent';
  total_visits: number;
  current_streak: number;
  last_checkin: string | null;
  date: string;
}

interface Subscription {
  id: number;
  user_id: number;
  gym_id: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  gym_name: string;
  days_total: number;
  days_remaining: number;
  subscription_type: string;
  price: number;
}

export default function HomeScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceStatus | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchData = async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      else setRefreshing(true);
      
      // Fetch user data and attendance status (required)
      const [userData, statusData] = await Promise.all([
        ApiService.getCurrentUser(),
        ApiService.getMyAttendanceStatus()
      ]);
      
      // Try to fetch subscription data (optional)
      let subscriptionData = null;
      try {
        subscriptionData = await ApiService.getMyActiveSubscription();
      } catch (subscriptionError) {
        console.log('No active subscription found');
      }
      
      setUser(userData);
      setAttendanceStatus(statusData);
      setSubscription(subscriptionData);
    } catch (error: any) {
      console.error('Failed to fetch data:', error);
      if (error.message?.includes('Invalid credentials')) {
        Alert.alert(
          'Session Expired',
          'Please log in again.',
          [
            {
              text: 'OK',
              onPress: () => router.replace('/auth/Login')
            }
          ]
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => fetchData(true);

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading your dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getCurrentDate = () => {
    const date = new Date();
    return date.toLocaleDateString('en-US', { 
      weekday: 'long',
      month: 'long', 
      day: 'numeric' 
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.greetingSection}>
              <Text style={styles.greetingText}>
                {getGreeting()}, {user?.name?.split(' ')[0] || 'User'}
              </Text>
              <Text style={styles.dateText}>{getCurrentDate()}</Text>
            </View>
            <TouchableOpacity style={styles.profileAvatar}>
              <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase()}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Attendance Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <View style={styles.statusIcon}>
              <Ionicons 
                name={attendanceStatus?.today_status === 'present' ? 'checkmark-circle' : 'time-outline'} 
                size={24} 
                color={attendanceStatus?.today_status === 'present' ? Colors.success : Colors.textSecondary} 
              />
            </View>
            <View style={styles.statusContent}>
              <Text style={styles.statusTitle}>
                {attendanceStatus?.today_status === 'present' ? 'Checked In Today' : 'Not Checked In'}
              </Text>
              <Text style={styles.statusSubtitle}>
                {attendanceStatus?.today_status === 'present' 
                  ? `Last check-in: ${attendanceStatus?.last_checkin ? new Date(attendanceStatus.last_checkin).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'Today'}`
                  : 'Tap check-in to mark your attendance'
                }
              </Text>
            </View>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          {/* Streak Card */}
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="flame" size={24} color={Colors.primary} />
            </View>
            <Text style={styles.statValue}>{attendanceStatus?.current_streak || 0}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>

          {/* Total Visits Card */}
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="analytics" size={24} color={Colors.primary} />
            </View>
            <Text style={styles.statValue}>{attendanceStatus?.total_visits || 0}</Text>
            <Text style={styles.statLabel}>Total Visits</Text>
          </View>
        </View>

        {/* Subscription Card */}
        {subscription ? (
          <View style={styles.subscriptionCard}>
            <View style={styles.subscriptionHeader}>
              <Text style={styles.subscriptionTitle}>Active Subscription</Text>
              <View style={styles.subscriptionBadge}>
                <Text style={styles.subscriptionBadgeText}>Active</Text>
              </View>
            </View>
            <Text style={styles.subscriptionPlan}>{subscription.subscription_type}</Text>
            <View style={styles.subscriptionProgress}>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill,
                    { width: `${((subscription.days_total - subscription.days_remaining) / subscription.days_total) * 100}%` }
                  ]}
                />
              </View>
              <Text style={styles.subscriptionDays}>
                {subscription.days_remaining} days remaining
              </Text>
            </View>
          </View>
        ) : (
          <TouchableOpacity 
            style={styles.subscriptionPrompt}
            onPress={() => router.push('/(tabs)/subscriptions')}
          >
            <Ionicons name="card-outline" size={24} color={Colors.primary} />
            <Text style={styles.subscriptionPromptText}>Get a subscription to access premium features</Text>
            <Ionicons name="arrow-forward" size={20} color={Colors.primary} />
          </TouchableOpacity>
        )}

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => router.push('/(tabs)/check-in')}
            >
              <View style={styles.actionIcon}>
                <Ionicons name="qr-code" size={24} color={Colors.primary} />
              </View>
              <Text style={styles.actionLabel}>Check In</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => router.push('/(tabs)/workouts')}
            >
              <View style={styles.actionIcon}>
                <Ionicons name="barbell" size={24} color={Colors.primary} />
              </View>
              <Text style={styles.actionLabel}>Workouts</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => router.push('/(tabs)/subscriptions')}
            >
              <View style={styles.actionIcon}>
                <Ionicons name="card" size={24} color={Colors.primary} />
              </View>
              <Text style={styles.actionLabel}>Subscription</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => router.push('/(tabs)/profile')}
            >
              <View style={styles.actionIcon}>
                <Ionicons name="person" size={24} color={Colors.primary} />
              </View>
              <Text style={styles.actionLabel}>Profile</Text>
            </TouchableOpacity>
          </View>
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
    backgroundColor: Colors.background,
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
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greetingSection: {
    flex: 1,
  },
  greetingText: {
    ...Typography.h2,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  dateText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  profileAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    ...Typography.h4,
    color: 'white',
    fontWeight: 'bold',
  },
  
  // Status Card
  statusCard: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    padding: Spacing.xl,
    ...Shadows.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.lg,
  },
  statusContent: {
    flex: 1,
  },
  statusTitle: {
    ...Typography.h4,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  statusSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  
  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    alignItems: 'center',
    ...Shadows.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  statValue: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: 'bold',
    marginBottom: Spacing.xs,
  },
  statLabel: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  
  // Subscription Card
  subscriptionCard: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    padding: Spacing.xl,
    ...Shadows.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  subscriptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  subscriptionTitle: {
    ...Typography.h4,
    color: Colors.textPrimary,
  },
  subscriptionBadge: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  subscriptionBadgeText: {
    ...Typography.caption,
    color: 'white',
    fontWeight: '600',
  },
  subscriptionPlan: {
    ...Typography.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  subscriptionProgress: {
    marginTop: Spacing.md,
  },
  progressBar: {
    height: 6,
    backgroundColor: Colors.border,
    borderRadius: 3,
    marginBottom: Spacing.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  subscriptionDays: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  subscriptionPrompt: {
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    padding: Spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  subscriptionPromptText: {
    ...Typography.body,
    color: Colors.primary,
    flex: 1,
    marginLeft: Spacing.md,
    marginRight: Spacing.md,
  },
  
  // Quick Actions
  quickActions: {
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  actionCard: {
    width: (width - Spacing.xl * 2 - Spacing.md) / 2,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    alignItems: 'center',
    ...Shadows.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  actionLabel: {
    ...Typography.label,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
});
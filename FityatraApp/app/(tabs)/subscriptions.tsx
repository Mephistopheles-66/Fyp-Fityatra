import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ApiService from '../../src/services/apiService';
import { Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

interface Plan {
  id: number;
  name: string;
  price: number;
  duration_days: number;
  features: string[];
  subscription_type: string;
}

interface Subscription {
  id: number;
  plan_name: string;
  days_remaining: number;
  days_total: number;
  gym_name: string;
  is_active: boolean;
  end_date: string;
}

const makeStyles = (C: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: C.background,
  },
  loadingText: {
    ...Typography.body,
    color: C.textSecondary,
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
    color: C.textPrimary,
    marginBottom: Spacing.xs,
  },
  headerSubtitle: {
    ...Typography.body,
    color: C.textSecondary,
  },

  // Current Plan Card
  currentPlanCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    ...Shadows.lg,
  },
  currentPlanHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: Spacing.md,
  },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    gap: Spacing.xs,
  },
  planBadgeText: {
    ...Typography.caption,
    color: 'white',
    fontWeight: 'bold',
  },
  currentPlanName: {
    ...Typography.h2,
    color: 'white',
    fontWeight: 'bold',
    marginBottom: Spacing.sm,
  },
  currentPlanDays: {
    ...Typography.body,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: Spacing.xs,
  },
  currentPlanGym: {
    ...Typography.bodySmall,
    color: 'rgba(255, 255, 255, 0.7)',
  },

  // No Plan Card
  noPlanCard: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
    alignItems: 'center',
    ...Shadows.sm,
  },
  noPlanIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  noPlanTitle: {
    ...Typography.h3,
    color: C.textPrimary,
    marginBottom: Spacing.xs,
  },
  noPlanSubtitle: {
    ...Typography.body,
    color: C.textSecondary,
    textAlign: 'center',
  },

  // Plans Section
  plansSection: {
    paddingHorizontal: Spacing.xl,
  },
  sectionTitle: {
    ...Typography.h2,
    color: C.textPrimary,
    marginBottom: Spacing.xs,
  },
  sectionSubtitle: {
    ...Typography.body,
    color: C.textSecondary,
    marginBottom: Spacing.xl,
  },

  // Plan Cards
  planCard: {
    backgroundColor: C.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
    ...Shadows.md,
    position: 'relative',
  },
  activePlanCard: {
    borderColor: C.primary,
    borderWidth: 2,
  },
  popularPlanCard: {
    borderColor: C.primary,
    borderWidth: 2,
    transform: [{ scale: 1.02 }],
  },
  popularBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: C.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderBottomLeftRadius: BorderRadius.sm,
    zIndex: 1,
  },
  popularBadgeText: {
    ...Typography.caption,
    color: 'white',
    fontWeight: 'bold',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  planName: {
    ...Typography.h3,
    color: C.textPrimary,
    fontWeight: 'bold',
    flex: 1,
  },
  planPrice: {
    ...Typography.h3,
    color: C.primary,
    fontWeight: 'bold',
  },
  planDuration: {
    ...Typography.body,
    color: C.textSecondary,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xs,
  },
  planType: {
    ...Typography.label,
    color: C.primary,
    fontWeight: '600',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
  },

  // Features
  featuresContainer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  featureIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: C.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  feature: {
    ...Typography.body,
    color: C.textPrimary,
    flex: 1,
  },

  // Subscribe Button
  subscribeButton: {
    flexDirection: 'row',
    backgroundColor: C.primary,
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
    ...Shadows.sm,
  },
  activeSubscribeButton: {
    backgroundColor: C.textSecondary,
  },
  purchasingButton: {
    backgroundColor: C.primary,
    opacity: 0.7,
  },
  subscribeButtonText: {
    ...Typography.label,
    color: 'white',
    fontWeight: 'bold',
  },
  activeSubscribeButtonText: {
    color: 'white',
  },
  expiryWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 152, 0, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 10,
    gap: 6,
  },
  expiryWarningText: {
    color: '#FF9800',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
});

export default function SubscriptionsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [currentSubscription, setCurrentSubscription] = useState<Subscription | null>(null);
  const [gyms, setGyms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<number | null>(null);

  const plans: Plan[] = [
    {
      id: 1,
      name: 'Basic',
      price: 1500,
      duration_days: 30,
      subscription_type: 'GYM ONLY',
      features: ['Gym Access', 'Basic Equipment', '30 Days Validity', 'Operating hours: 6AM–10PM']
    },
    {
      id: 2,
      name: 'Premium',
      price: 3500,
      duration_days: 30,
      subscription_type: 'GYM + TRAINER',
      features: ['All Basic Features', 'Personal Trainer (2×/week)', 'Group Classes', 'Nutrition Consultation', '24/7 Access']
    },
    {
      id: 3,
      name: 'Quarterly',
      price: 9000,
      duration_days: 90,
      subscription_type: '3-MONTH PLAN',
      features: ['All Premium Features', '10% Discount', 'Priority Booking', 'Guest Passes (2/month)', '90 Days Validity']
    },
    {
      id: 4,
      name: 'Yearly',
      price: 30000,
      duration_days: 365,
      subscription_type: 'ANNUAL PLAN',
      features: ['All Premium Features', '30% Discount', 'Unlimited Guest Passes', 'Free Merchandise', 'Annual Health Checkup']
    }
  ];

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const [subscriptionData, gymsData] = await Promise.all([
        ApiService.getMyActiveSubscription().catch(() => null),
        ApiService.getAllGyms()
      ]);

      setCurrentSubscription(subscriptionData as Subscription | null);
      setGyms((gymsData as any[]) || []);
    } catch (error) {
      console.error('Failed to fetch subscription data:', error);
      Alert.alert('Error', 'Failed to load subscription data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    fetchData(true);
  };

  const handleSubscribe = async (plan: Plan) => {
    if (currentSubscription?.is_active) {
      Alert.alert('Info', 'You already have an active subscription');
      return;
    }

    if (gyms.length === 0) {
      Alert.alert('Error', 'No gyms available');
      return;
    }

    Alert.alert(
      'Confirm Purchase',
      `Subscribe to ${plan.name} for Rs. ${plan.price.toLocaleString()}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Subscribe', onPress: () => processPurchase(plan) }
      ]
    );
  };

  const processPurchase = async (plan: Plan) => {
    try {
      setPurchasing(plan.id);

      await ApiService.createSubscription({
        gym_id: gyms[0].id,
        plan_name: plan.name,
        duration_days: plan.duration_days,
        price: plan.price
      });

      Alert.alert(
        '🎉 Success!',
        `Your ${plan.name} has been activated!`,
        [{ text: 'OK', onPress: () => fetchData() }]
      );
    } catch (error: any) {
      console.error('Subscription error:', error);
      Alert.alert('Error', error.message || 'Failed to create subscription');
    } finally {
      setPurchasing(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading subscriptions...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Subscriptions</Text>
        <Text style={styles.headerSubtitle}>Manage your fitness membership</Text>
      </View>

      {/* Current Plan */}
      {currentSubscription ? (
        <LinearGradient
          colors={[colors.primary, colors.primaryDark]}
          style={styles.currentPlanCard}
        >
          <View style={styles.currentPlanHeader}>
            <View style={styles.planBadge}>
              <Ionicons name="checkmark-circle" size={20} color="white" />
              <Text style={styles.planBadgeText}>ACTIVE</Text>
            </View>
          </View>
          <Text style={styles.currentPlanName}>{currentSubscription.plan_name}</Text>
          <Text style={styles.currentPlanDays}>
            {currentSubscription.days_remaining} days remaining
          </Text>
          <Text style={styles.currentPlanGym}>{currentSubscription.gym_name}</Text>
          {currentSubscription.days_remaining <= 7 && (
            <View style={styles.expiryWarning}>
              <Ionicons name="warning-outline" size={16} color="#FF9800" />
              <Text style={styles.expiryWarningText}>
                Your plan expires soon! Renew to keep access.
              </Text>
            </View>
          )}
        </LinearGradient>
      ) : (
        <View style={styles.noPlanCard}>
          <View style={styles.noPlanIcon}>
            <Ionicons name="fitness-outline" size={32} color={colors.textSecondary} />
          </View>
          <Text style={styles.noPlanTitle}>No Active Plan</Text>
          <Text style={styles.noPlanSubtitle}>Choose a plan below to get started with your fitness journey</Text>
        </View>
      )}

      {/* Available Plans */}
      <View style={styles.plansSection}>
        <Text style={styles.sectionTitle}>Available Plans</Text>
        <Text style={styles.sectionSubtitle}>Choose the plan that fits your fitness goals</Text>

        {plans.map((plan, index) => {
          const isActive = currentSubscription?.plan_name === plan.name;
          const isPurchasing = purchasing === plan.id;
          const isPopular = index === 1;

          return (
            <View key={plan.id} style={[
              styles.planCard,
              isActive && styles.activePlanCard,
              isPopular && styles.popularPlanCard
            ]}>
              {isPopular && (
                <View style={styles.popularBadge}>
                  <Text style={styles.popularBadgeText}>MOST POPULAR</Text>
                </View>
              )}

              <View style={styles.planHeader}>
                <Text style={styles.planName}>{plan.name}</Text>
                <Text style={styles.planPrice}>₹{plan.price.toLocaleString()}</Text>
              </View>

              <Text style={styles.planDuration}>{plan.duration_days} Days Validity</Text>
              <Text style={styles.planType}>{plan.subscription_type}</Text>

              <View style={styles.featuresContainer}>
                {plan.features.map((feature, featureIndex) => (
                  <View key={featureIndex} style={styles.featureRow}>
                    <View style={styles.featureIcon}>
                      <Ionicons name="checkmark" size={14} color={colors.primary} />
                    </View>
                    <Text style={styles.feature}>{feature}</Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                style={[
                  styles.subscribeButton,
                  isActive && styles.activeSubscribeButton,
                  isPurchasing && styles.purchasingButton
                ]}
                onPress={() => handleSubscribe(plan)}
                disabled={isActive || isPurchasing}
              >
                {isPurchasing ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Text style={[
                      styles.subscribeButtonText,
                      isActive && styles.activeSubscribeButtonText
                    ]}>
                      {isActive ? 'ACTIVE PLAN' : 'SUBSCRIBE NOW'}
                    </Text>
                    {!isActive && (
                      <Ionicons name="arrow-forward" size={16} color="white" />
                    )}
                  </>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

import React, { useState, useEffect } from 'react';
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
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';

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
  subscription_type: string;
  days_remaining: number;
  gym_name: string;
  is_active: boolean;
}

export default function SubscriptionsScreen() {
  const [currentSubscription, setCurrentSubscription] = useState<Subscription | null>(null);
  const [gyms, setGyms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<number | null>(null);

  const plans: Plan[] = [
    {
      id: 1,
      name: 'Basic Plan',
      price: 5000,
      duration_days: 30,
      subscription_type: 'GYM ONLY',
      features: ['Gym Access', 'Basic Equipment', '30 Days Validity']
    },
    {
      id: 2,
      name: 'Gold Plan',
      price: 13500,
      duration_days: 90,
      subscription_type: 'GYM + CARDIO',
      features: ['Gym Access', 'Cardio Equipment', 'Workout Plans', '90 Days Validity']
    },
    {
      id: 3,
      name: 'Premium Plan',
      price: 25000,
      duration_days: 180,
      subscription_type: 'ALL ACCESS',
      features: ['All Gym Access', 'Personal Trainer', 'Nutrition Plans', 'Analytics', '180 Days Validity']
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
      
      setCurrentSubscription(subscriptionData);
      setGyms(gymsData || []);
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
        gym_id: gyms[0].id, // Use first available gym
        subscription_type: plan.subscription_type,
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
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading subscriptions...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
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
          colors={[Colors.primary, Colors.primaryDark]}
          style={styles.currentPlanCard}
        >
          <View style={styles.currentPlanHeader}>
            <View style={styles.planBadge}>
              <Ionicons name="checkmark-circle" size={20} color="white" />
              <Text style={styles.planBadgeText}>ACTIVE</Text>
            </View>
          </View>
          <Text style={styles.currentPlanName}>{currentSubscription.subscription_type}</Text>
          <Text style={styles.currentPlanDays}>
            {currentSubscription.days_remaining} days remaining
          </Text>
          <Text style={styles.currentPlanGym}>{currentSubscription.gym_name}</Text>
        </LinearGradient>
      ) : (
        <View style={styles.noPlanCard}>
          <View style={styles.noPlanIcon}>
            <Ionicons name="fitness-outline" size={32} color={Colors.textSecondary} />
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
          const isActive = currentSubscription?.subscription_type === plan.subscription_type;
          const isPurchasing = purchasing === plan.id;
          const isPopular = index === 1; // Make Gold plan popular
          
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
                      <Ionicons name="checkmark" size={14} color={Colors.primary} />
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
  headerTitle: {
    ...Typography.h1,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  headerSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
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
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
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
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  noPlanTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  noPlanSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  
  // Plans Section
  plansSection: {
    paddingHorizontal: Spacing.xl,
  },
  sectionTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  sectionSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.xl,
  },
  
  // Plan Cards
  planCard: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
    ...Shadows.md,
    position: 'relative',
  },
  activePlanCard: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  popularPlanCard: {
    borderColor: Colors.primary,
    borderWidth: 2,
    transform: [{ scale: 1.02 }],
  },
  popularBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: Colors.primary,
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
    color: Colors.textPrimary,
    fontWeight: 'bold',
    flex: 1,
  },
  planPrice: {
    ...Typography.h3,
    color: Colors.primary,
    fontWeight: 'bold',
  },
  planDuration: {
    ...Typography.body,
    color: Colors.textSecondary,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xs,
  },
  planType: {
    ...Typography.label,
    color: Colors.primary,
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
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  feature: {
    ...Typography.body,
    color: Colors.textPrimary,
    flex: 1,
  },
  
  // Subscribe Button
  subscribeButton: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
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
    backgroundColor: Colors.textSecondary,
  },
  purchasingButton: {
    backgroundColor: Colors.primary,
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
});

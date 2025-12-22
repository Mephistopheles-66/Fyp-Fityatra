import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  SafeAreaView, 
  TouchableOpacity,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';

const { width } = Dimensions.get('window');

interface WorkoutCategory {
  id: string;
  title: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  exercises: number;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

export default function WorkoutsScreen() {
  const router = useRouter();

  const workoutCategories: WorkoutCategory[] = [
    {
      id: '1',
      title: 'Full Body Strength',
      description: 'Complete workout targeting all major muscle groups',
      difficulty: 'Intermediate',
      duration: '45 min',
      exercises: 8,
      icon: 'barbell',
      color: Colors.primary,
    },
    {
      id: '2',
      title: 'Cardio Blast',
      description: 'High-intensity cardio for maximum calorie burn',
      difficulty: 'Beginner',
      duration: '30 min',
      exercises: 6,
      icon: 'flash',
      color: '#FF6B35',
    },
    {
      id: '3',
      title: 'Core & Abs',
      description: 'Focused core strengthening and ab definition',
      difficulty: 'Intermediate',
      duration: '25 min',
      exercises: 10,
      icon: 'body',
      color: '#8B5CF6',
    },
    {
      id: '4',
      title: 'Upper Body',
      description: 'Build strength in chest, shoulders, and arms',
      difficulty: 'Advanced',
      duration: '40 min',
      exercises: 7,
      icon: 'fitness',
      color: '#10B981',
    },
    {
      id: '5',
      title: 'Yoga Flow',
      description: 'Flexibility and mindfulness practice',
      difficulty: 'Beginner',
      duration: '35 min',
      exercises: 12,
      icon: 'leaf',
      color: '#F59E0B',
    },
    {
      id: '6',
      title: 'HIIT Training',
      description: 'High-intensity interval training for quick results',
      difficulty: 'Advanced',
      duration: '20 min',
      exercises: 5,
      icon: 'timer',
      color: '#EF4444',
    },
  ];

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner': return '#10B981';
      case 'Intermediate': return '#F59E0B';
      case 'Advanced': return '#EF4444';
      default: return Colors.textSecondary;
    }
  };

  const renderWorkoutCard = (workout: WorkoutCategory) => (
    <TouchableOpacity
      key={workout.id}
      style={styles.workoutCard}
      onPress={() => router.push('/workouts/workout-plan-list')}
      activeOpacity={0.8}
    >
      <View style={styles.workoutHeader}>
        <View style={[styles.workoutIcon, { backgroundColor: `${workout.color}20` }]}>
          <Ionicons name={workout.icon} size={28} color={workout.color} />
        </View>
        <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(workout.difficulty) }]}>
          <Text style={styles.difficultyText}>{workout.difficulty}</Text>
        </View>
      </View>
      
      <View style={styles.workoutContent}>
        <Text style={styles.workoutTitle}>{workout.title}</Text>
        <Text style={styles.workoutDescription}>{workout.description}</Text>
        
        <View style={styles.workoutStats}>
          <View style={styles.statItem}>
            <Ionicons name="time-outline" size={16} color={Colors.textSecondary} />
            <Text style={styles.statText}>{workout.duration}</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="list-outline" size={16} color={Colors.textSecondary} />
            <Text style={styles.statText}>{workout.exercises} exercises</Text>
          </View>
        </View>
      </View>
      
      <View style={styles.workoutFooter}>
        <TouchableOpacity 
          style={[styles.startButton, { backgroundColor: workout.color }]}
          onPress={() => router.push('/workouts/workout-plan-list')}
        >
          <Text style={styles.startButtonText}>Start Workout</Text>
          <Ionicons name="arrow-forward" size={16} color="white" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Workout Plans</Text>
          <Text style={styles.headerSubtitle}>Choose your fitness journey</Text>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
            </View>
            <Text style={styles.statValue}>5</Text>
            <Text style={styles.statLabel}>This Week</Text>
          </View>
          
          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Ionicons name="flame-outline" size={20} color={Colors.primary} />
            </View>
            <Text style={styles.statValue}>1,240</Text>
            <Text style={styles.statLabel}>Calories</Text>
          </View>
          
          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Ionicons name="time-outline" size={20} color={Colors.primary} />
            </View>
            <Text style={styles.statValue}>3h 45m</Text>
            <Text style={styles.statLabel}>Total Time</Text>
          </View>
        </View>

        {/* Featured Workout */}
        <View style={styles.featuredSection}>
          <Text style={styles.sectionTitle}>Featured Today</Text>
          <TouchableOpacity style={styles.featuredCard}>
            <View style={styles.featuredContent}>
              <View style={styles.featuredIcon}>
                <Ionicons name="star" size={24} color="#FFD700" />
              </View>
              <View style={styles.featuredText}>
                <Text style={styles.featuredTitle}>Morning Energy Boost</Text>
                <Text style={styles.featuredDescription}>Perfect 15-minute routine to start your day</Text>
              </View>
              <Ionicons name="play-circle" size={32} color={Colors.primary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Workout Categories */}
        <View style={styles.workoutsSection}>
          <Text style={styles.sectionTitle}>All Workouts</Text>
          <View style={styles.workoutsGrid}>
            {workoutCategories.map(renderWorkoutCard)}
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
  
  // Stats
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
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
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  statValue: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: 'bold',
    marginBottom: Spacing.xs,
  },
  statLabel: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  
  // Featured Section
  featuredSection: {
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  featuredCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  featuredContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  featuredIcon: {
    marginRight: Spacing.md,
  },
  featuredText: {
    flex: 1,
  },
  featuredTitle: {
    ...Typography.h4,
    color: Colors.primary,
    marginBottom: Spacing.xs,
  },
  featuredDescription: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  
  // Workouts Section
  workoutsSection: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  workoutsGrid: {
    gap: Spacing.lg,
  },
  workoutCard: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    ...Shadows.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  workoutIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  difficultyBadge: {
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  difficultyText: {
    ...Typography.caption,
    color: 'white',
    fontWeight: '600',
  },
  workoutContent: {
    marginBottom: Spacing.lg,
  },
  workoutTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  workoutDescription: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
    lineHeight: 22,
  },
  workoutStats: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  workoutFooter: {
    alignItems: 'flex-end',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.xs,
  },
  startButtonText: {
    ...Typography.label,
    color: 'white',
    fontWeight: '600',
  },
});
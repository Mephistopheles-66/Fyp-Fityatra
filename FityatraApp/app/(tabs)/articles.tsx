import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';

type Article = {
  id: number;
  title: string;
  description: string;
  category: string;
  readTime: string;
  image?: string;
  featured?: boolean;
};

export default function ArticlesScreen() {
  const [refreshing, setRefreshing] = useState(false);

  const articles: Article[] = [
    {
      id: 1,
      title: '5 Tips for Full Body Workouts',
      description: 'Maximize your gains with these effective full-body exercises and training techniques.',
      category: 'Training',
      readTime: '5 min read',
      featured: true,
    },
    {
      id: 2,
      title: 'Push-Pull-Legs Explained',
      description: 'Learn how to structure your PPL routine for better results and optimal muscle growth.',
      category: 'Workout Plans',
      readTime: '8 min read',
    },
    {
      id: 3,
      title: 'Nutrition for Muscle Growth',
      description: 'Essential tips on diet and supplements for optimal gains and body composition.',
      category: 'Nutrition',
      readTime: '6 min read',
    },
    {
      id: 4,
      title: 'Stay Consistent: Tracking Your Workouts',
      description: 'How to monitor progress and maintain long-term consistency in your fitness journey.',
      category: 'Motivation',
      readTime: '4 min read',
    },
    {
      id: 5,
      title: 'Recovery and Rest Days',
      description: 'Understanding the importance of rest and recovery in your training program.',
      category: 'Recovery',
      readTime: '7 min read',
    },
    {
      id: 6,
      title: 'Cardio vs Strength Training',
      description: 'Finding the right balance between cardiovascular and resistance training.',
      category: 'Training',
      readTime: '6 min read',
    },
  ];

  const onRefresh = () => {
    setRefreshing(true);
    // Simulate API call
    setTimeout(() => setRefreshing(false), 1000);
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Training': return Colors.primary;
      case 'Nutrition': return '#FF6B35';
      case 'Recovery': return '#6B73FF';
      case 'Motivation': return '#FF3B30';
      case 'Workout Plans': return '#30D158';
      default: return Colors.textSecondary;
    }
  };

  const featuredArticle = articles.find(article => article.featured);
  const regularArticles = articles.filter(article => !article.featured);

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Fitness Articles</Text>
        <Text style={styles.headerSubtitle}>Expert tips and guides for your fitness journey</Text>
      </View>

      {/* Featured Article */}
      {featuredArticle && (
        <TouchableOpacity style={styles.featuredCard}>
          <LinearGradient
            colors={[Colors.primary, Colors.primaryDark]}
            style={styles.featuredGradient}
          >
            <View style={styles.featuredBadge}>
              <Ionicons name="star" size={14} color="white" />
              <Text style={styles.featuredBadgeText}>FEATURED</Text>
            </View>
            <Text style={styles.featuredTitle}>{featuredArticle.title}</Text>
            <Text style={styles.featuredDescription}>{featuredArticle.description}</Text>
            <View style={styles.featuredMeta}>
              <View style={styles.featuredMetaItem}>
                <Ionicons name="time-outline" size={16} color="rgba(255,255,255,0.8)" />
                <Text style={styles.featuredMetaText}>{featuredArticle.readTime}</Text>
              </View>
              <View style={styles.featuredMetaItem}>
                <Ionicons name="bookmark-outline" size={16} color="rgba(255,255,255,0.8)" />
                <Text style={styles.featuredMetaText}>{featuredArticle.category}</Text>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* Articles Grid */}
      <View style={styles.articlesSection}>
        <Text style={styles.sectionTitle}>Latest Articles</Text>
        
        {regularArticles.map((article) => (
          <TouchableOpacity key={article.id} style={styles.articleCard}>
            <View style={styles.articleContent}>
              <View style={styles.articleHeader}>
                <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(article.category) + '20' }]}>
                  <Text style={[styles.categoryText, { color: getCategoryColor(article.category) }]}>
                    {article.category}
                  </Text>
                </View>
                <View style={styles.readTime}>
                  <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
                  <Text style={styles.readTimeText}>{article.readTime}</Text>
                </View>
              </View>
              
              <Text style={styles.articleTitle}>{article.title}</Text>
              <Text style={styles.articleDescription}>{article.description}</Text>
              
              <View style={styles.articleFooter}>
                <View style={styles.articleActions}>
                  <TouchableOpacity style={styles.actionButton}>
                    <Ionicons name="bookmark-outline" size={18} color={Colors.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionButton}>
                    <Ionicons name="share-outline" size={18} color={Colors.textSecondary} />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity style={styles.readButton}>
                  <Text style={styles.readButtonText}>Read More</Text>
                  <Ionicons name="arrow-forward" size={14} color={Colors.primary} />
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
  
  // Featured Article
  featuredCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadows.lg,
  },
  featuredGradient: {
    padding: Spacing.xl,
    position: 'relative',
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  featuredBadgeText: {
    ...Typography.caption,
    color: 'white',
    fontWeight: 'bold',
  },
  featuredTitle: {
    ...Typography.h2,
    color: 'white',
    fontWeight: 'bold',
    marginBottom: Spacing.md,
  },
  featuredDescription: {
    ...Typography.body,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: Spacing.lg,
    lineHeight: 22,
  },
  featuredMeta: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  featuredMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  featuredMetaText: {
    ...Typography.bodySmall,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  
  // Articles Section
  articlesSection: {
    paddingHorizontal: Spacing.xl,
  },
  sectionTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    marginBottom: Spacing.xl,
  },
  
  // Article Cards
  articleCard: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
    ...Shadows.md,
  },
  articleContent: {
    padding: Spacing.xl,
  },
  articleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  categoryBadge: {
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  categoryText: {
    ...Typography.caption,
    fontWeight: '600',
  },
  readTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  readTimeText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  articleTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: 'bold',
    marginBottom: Spacing.sm,
    lineHeight: 24,
  },
  articleDescription: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  articleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  articleActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  readButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  readButtonText: {
    ...Typography.label,
    color: Colors.primary,
    fontWeight: '600',
  },
});

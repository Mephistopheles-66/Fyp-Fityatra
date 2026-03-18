import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { useRouter } from 'expo-router';
import ApiService from '../../src/services/apiService';

// Article shape returned by the backend
type Article = {
  id: number;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  views: number;
  published_at: string | null;
};

const makeStyles = (C: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },
  centeredContainer: {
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
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  headerTitle: {
    ...Typography.h2,
    color: C.textPrimary,
    marginBottom: Spacing.xs,
  },
  headerSubtitle: {
    ...Typography.body,
    color: C.textSecondary,
  },

  // Error / empty states
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.isDark ? '#2D1515' : '#FEF2F2',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  errorText: {
    ...Typography.body,
    color: C.error,
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xl * 3,
  },
  emptyText: {
    ...Typography.h3,
    color: C.textPrimary,
    marginTop: Spacing.lg,
  },
  emptySubText: {
    ...Typography.body,
    color: C.textSecondary,
    marginTop: Spacing.sm,
  },

  // Featured card
  featuredCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadows.lg,
  },
  featuredGradient: {
    padding: Spacing.xl,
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

  // Articles section
  articlesSection: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  sectionTitle: {
    ...Typography.h2,
    color: C.textPrimary,
    marginBottom: Spacing.xl,
  },

  // Article card
  articleCard: {
    backgroundColor: C.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: C.border,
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
    color: C.textSecondary,
  },
  articleTitle: {
    ...Typography.h3,
    color: C.textPrimary,
    fontWeight: 'bold',
    marginBottom: Spacing.sm,
    lineHeight: 24,
  },
  articleDescription: {
    ...Typography.body,
    color: C.textSecondary,
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  articleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  authorText: {
    ...Typography.bodySmall,
    color: C.textSecondary,
  },
  readButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  readButtonText: {
    ...Typography.label,
    color: C.primary,
    fontWeight: '600',
  },
});

export default function ArticlesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getCategoryColor = (category: string) => {
    const map: Record<string, string> = {
      'Fitness Tips': colors.primary,
      'Nutrition': '#FF6B35',
      'Recovery': '#6B73FF',
      'Motivation': '#FF3B30',
      'Workout Plans': '#30D158',
      'Health': '#F59E0B',
    };
    return map[category] || colors.textSecondary;
  };

  const fetchArticles = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError(null);
      const data = await ApiService.getArticles(20) as Article[];
      setArticles(data);
    } catch (err: any) {
      console.error('Failed to fetch articles:', err);
      setError('Could not load articles. Pull down to refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const onRefresh = () => fetchArticles(true);

  if (loading) {
    return (
      <SafeAreaView style={styles.centeredContainer} edges={['top']}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading articles...</Text>
      </SafeAreaView>
    );
  }

  const featuredArticle = articles[0] || null;
  const regularArticles = articles.slice(1);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Fitness Articles</Text>
        <Text style={styles.headerSubtitle}>Expert tips and guides for your fitness journey</Text>
      </View>

      {/* Error state */}
      {error && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle-outline" size={18} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* No articles yet */}
      {!error && articles.length === 0 && (
        <View style={styles.emptyContainer}>
          <Ionicons name="document-text-outline" size={48} color={colors.textSecondary} />
          <Text style={styles.emptyText}>No articles published yet.</Text>
          <Text style={styles.emptySubText}>Check back soon!</Text>
        </View>
      )}

      {/* Featured Article (first in list) */}
      {featuredArticle && (
        <TouchableOpacity
          style={styles.featuredCard}
          activeOpacity={0.85}
          onPress={() => router.push(`/article-detail?id=${featuredArticle.id}`)}
        >
          <LinearGradient
            colors={[colors.primary, colors.primaryDark]}
            style={styles.featuredGradient}
          >
            <View style={styles.featuredBadge}>
              <Ionicons name="star" size={14} color="white" />
              <Text style={styles.featuredBadgeText}>FEATURED</Text>
            </View>
            <Text style={styles.featuredTitle}>{featuredArticle.title}</Text>
            <Text style={styles.featuredDescription} numberOfLines={3}>
              {featuredArticle.excerpt}
            </Text>
            <View style={styles.featuredMeta}>
              <View style={styles.featuredMetaItem}>
                <Ionicons name="bookmark-outline" size={16} color="rgba(255,255,255,0.8)" />
                <Text style={styles.featuredMetaText}>{featuredArticle.category}</Text>
              </View>
              {featuredArticle.views > 0 && (
                <View style={styles.featuredMetaItem}>
                  <Ionicons name="eye-outline" size={16} color="rgba(255,255,255,0.8)" />
                  <Text style={styles.featuredMetaText}>{featuredArticle.views} views</Text>
                </View>
              )}
            </View>
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* Article list */}
      <View style={styles.articlesSection}>
        {regularArticles.length > 0 && (
          <Text style={styles.sectionTitle}>Latest Articles</Text>
        )}

        {regularArticles.map((article) => (
          <TouchableOpacity
            key={article.id}
            style={styles.articleCard}
            activeOpacity={0.85}
            onPress={() => router.push(`/article-detail?id=${article.id}`)}
          >
            <View style={styles.articleContent}>
              {/* Category & meta row */}
              <View style={styles.articleHeader}>
                <View style={[
                  styles.categoryBadge,
                  { backgroundColor: getCategoryColor(article.category) + '20' }
                ]}>
                  <Text style={[
                    styles.categoryText,
                    { color: getCategoryColor(article.category) }
                  ]}>
                    {article.category}
                  </Text>
                </View>
                {article.views > 0 && (
                  <View style={styles.readTime}>
                    <Ionicons name="eye-outline" size={14} color={colors.textSecondary} />
                    <Text style={styles.readTimeText}>{article.views} views</Text>
                  </View>
                )}
              </View>

              <Text style={styles.articleTitle}>{article.title}</Text>
              <Text style={styles.articleDescription} numberOfLines={3}>
                {article.excerpt}
              </Text>

              {/* Footer */}
              <View style={styles.articleFooter}>
                <Text style={styles.authorText}>By {article.author}</Text>
                <View style={styles.readButton}>
                  <Text style={styles.readButtonText}>Read More</Text>
                  <Ionicons name="arrow-forward" size={14} color={colors.primary} />
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
    </SafeAreaView>
  );
}

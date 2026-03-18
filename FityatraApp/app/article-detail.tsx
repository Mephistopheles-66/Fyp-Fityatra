import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius } from '@/constants/theme';
import ApiService from '../src/services/apiService';

interface ArticleDetail {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  views: number;
  published_at: string | null;
}

const getCategoryColor = (category: string) => {
  const map: Record<string, string> = {
    'Fitness Tips': Colors.primary,
    'Nutrition': '#FF6B35',
    'Recovery': '#6B73FF',
    'Motivation': '#FF3B30',
    'Workout Plans': '#30D158',
    'Health': '#F59E0B',
    'Equipment': '#8B5CF6',
  };
  return map[category] || Colors.textSecondary;
};

export default function ArticleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) fetchArticle(parseInt(id));
  }, [id]);

  const fetchArticle = async (articleId: number) => {
    try {
      setLoading(true);
      const data = await ApiService.getArticleDetail(articleId) as ArticleDetail;
      setArticle(data);
    } catch {
      setError('Could not load article. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!article) return;
    try {
      await Share.share({
        title: article.title,
        message: `${article.title}\n\n${article.excerpt}\n\nRead on FitYatra`,
      });
    } catch {}
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const catColor = getCategoryColor(article?.category ?? '');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          {article?.category || 'Article'}
        </Text>
        <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
          <Ionicons name="share-outline" size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading article...</Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => id && fetchArticle(parseInt(id))}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : article ? (
        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Category badge */}
          <View style={styles.metaRow}>
            <View style={[styles.categoryBadge, { backgroundColor: catColor + '20' }]}>
              <Text style={[styles.categoryText, { color: catColor }]}>{article.category}</Text>
            </View>
            {article.views > 0 && (
              <View style={styles.viewRow}>
                <Ionicons name="eye-outline" size={14} color={Colors.textSecondary} />
                <Text style={styles.viewText}>{article.views} views</Text>
              </View>
            )}
          </View>

          {/* Title */}
          <Text style={styles.title}>{article.title}</Text>

          {/* Author & date */}
          <View style={styles.authorRow}>
            <View style={styles.authorAvatar}>
              <Text style={styles.authorAvatarText}>
                {article.author.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={styles.authorName}>{article.author}</Text>
              {article.published_at && (
                <Text style={styles.publishDate}>{formatDate(article.published_at)}</Text>
              )}
            </View>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Excerpt (lead paragraph) */}
          <Text style={styles.excerpt}>{article.excerpt}</Text>

          {/* Full content */}
          {article.content ? (
            <Text style={styles.content}>{article.content}</Text>
          ) : null}

          {/* Bottom padding */}
          <View style={{ height: 48 }} />
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.border + '60',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  topBarTitle: {
    flex: 1,
    ...Typography.label,
    color: Colors.textSecondary,
  },
  shareButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Centered states
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.md,
  },
  errorText: {
    ...Typography.body,
    color: '#EF4444',
    textAlign: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  retryButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  retryButtonText: {
    ...Typography.label,
    color: 'white',
    fontWeight: '600',
  },

  // Article content
  scroll: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  categoryBadge: {
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  categoryText: {
    ...Typography.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  viewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },

  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: Colors.textPrimary,
    lineHeight: 34,
    marginBottom: Spacing.lg,
  },

  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  authorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorAvatarText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  authorName: {
    ...Typography.label,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  publishDate: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },

  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginBottom: Spacing.xl,
  },

  excerpt: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    fontSize: 16,
    lineHeight: 26,
    marginBottom: Spacing.xl,
    fontStyle: 'italic',
  },

  content: {
    ...Typography.body,
    color: Colors.textPrimary,
    lineHeight: 26,
    fontSize: 15,
  },
});

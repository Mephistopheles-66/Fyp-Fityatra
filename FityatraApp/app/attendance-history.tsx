import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import ApiService from '../src/services/apiService';

interface AttendanceRecord {
  id: number;
  check_in: string;
  check_out: string | null;
  gym_id: number;
  date: string;
}

const formatTime = (dateStr: string) => {
  return new Date(dateStr).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

const groupByDate = (records: AttendanceRecord[]) => {
  const grouped: { date: string; items: AttendanceRecord[] }[] = [];
  const map = new Map<string, AttendanceRecord[]>();

  for (const rec of records) {
    const key = rec.date;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(rec);
  }

  map.forEach((items, date) => {
    grouped.push({ date, items });
  });

  return grouped.sort((a, b) => b.date.localeCompare(a.date));
};

export default function AttendanceHistoryScreen() {
  const router = useRouter();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const data = await ApiService.getAttendanceHistory(60) as AttendanceRecord[];
      setRecords(data);
    } catch {
      setError('Could not load history. Pull down to refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const grouped = groupByDate(records);

  const renderGroup = ({ item }: { item: { date: string; items: AttendanceRecord[] } }) => (
    <View style={styles.dateGroup}>
      <View style={styles.dateHeader}>
        <Text style={styles.dateLabel}>{formatDate(item.date)}</Text>
        <View style={styles.dateLine} />
      </View>
      {item.items.map((rec) => (
        <View key={rec.id} style={styles.recordCard}>
          <View style={styles.recordIcon}>
            <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
          </View>
          <View style={styles.recordInfo}>
            <Text style={styles.recordTitle}>Gym Check-in</Text>
            <Text style={styles.recordTime}>
              {formatTime(rec.check_in)}
              {rec.check_out ? ` – ${formatTime(rec.check_out)}` : '  (no check-out)'}
            </Text>
          </View>
          <View style={styles.recordBadge}>
            <Text style={styles.recordBadgeText}>+10 pts</Text>
          </View>
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Attendance History</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Stats bar */}
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{records.length}</Text>
          <Text style={styles.statLabel}>Total Visits</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{records.length * 10}</Text>
          <Text style={styles.statLabel}>Points Earned</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{grouped.length}</Text>
          <Text style={styles.statLabel}>Active Days</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : records.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="calendar-outline" size={56} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>No check-ins yet</Text>
          <Text style={styles.emptySubtext}>Start scanning QR codes to build your history!</Text>
        </View>
      ) : (
        <FlatList
          data={grouped}
          keyExtractor={(item) => item.date}
          renderItem={renderGroup}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchHistory(true)}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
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
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '700',
  },

  statsBar: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  statLabel: {
    ...Typography.bodySmall,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginVertical: 4,
  },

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
  },
  emptyTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  emptySubtext: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },

  listContent: {
    padding: Spacing.xl,
    paddingBottom: Spacing.xl * 2,
  },

  dateGroup: {
    marginBottom: Spacing.xl,
  },
  dateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  dateLabel: {
    ...Typography.label,
    color: Colors.textSecondary,
    fontWeight: '600',
    flexShrink: 0,
  },
  dateLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },

  recordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.sm,
  },
  recordIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  recordInfo: {
    flex: 1,
  },
  recordTitle: {
    ...Typography.label,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  recordTime: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  recordBadge: {
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  recordBadgeText: {
    ...Typography.caption,
    color: Colors.primary,
    fontWeight: '700',
  },
});

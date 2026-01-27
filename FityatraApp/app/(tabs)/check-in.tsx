import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import ApiService from '../../src/services/apiService';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

interface AttendanceStatus {
  today_status: 'present' | 'absent';
  total_visits: number;
  current_streak: number;
  last_checkin: string | null;
  date: string;
}

const makeStyles = (C: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.pageBg,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    color: C.textPrimary,
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    color: C.textSecondary,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  statusCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 40,
    width: '100%',
    borderWidth: 1,
    borderColor: C.border,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  statusLabel: {
    color: C.textSecondary,
    fontSize: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  presentBadge: {
    backgroundColor: '#00C853',
  },
  absentBadge: {
    backgroundColor: C.backgroundSecondary,
  },
  statusText: {
    color: C.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    color: C.primary,
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    color: C.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  scanButton: {
    backgroundColor: C.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    marginBottom: 20,
  },
  disabledButton: {
    backgroundColor: C.backgroundSecondary,
  },
  scanButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  disabledButtonText: {
    color: C.textSecondary,
  },
  lastCheckinText: {
    color: C.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  loadingText: {
    color: C.textSecondary,
    fontSize: 16,
    marginTop: 20,
  },
  errorTitle: {
    color: C.textPrimary,
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
  },
  errorText: {
    color: C.textSecondary,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  // Scanner overlay (always dark — it overlays camera)
  scannerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  scannerHeader: {
    padding: 20,
    alignItems: 'flex-end',
  },
  closeButton: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 20,
    padding: 8,
  },
  scannerFrame: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerBox: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#00C853',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  scannerFooter: {
    padding: 40,
    alignItems: 'center',
  },
  scannerText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  processingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  processingText: {
    color: '#FFFFFF',
    fontSize: 16,
    marginLeft: 8,
  },
});

export default function CheckInScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceStatus | null>(null);

  useEffect(() => {
    loadAttendanceStatus();
  }, []);

  const loadAttendanceStatus = async () => {
    try {
      const status = await ApiService.getMyAttendanceStatus();
      setAttendanceStatus(status);
    } catch (error) {
      console.error('Failed to load attendance status:', error);
    }
  };

  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (loading) return;

    setScanning(false);
    setLoading(true);

    try {
      const result = await ApiService.checkIn(data, 1);

      Alert.alert(
        '✅ Check-in Successful!',
        `Welcome to ${result.gym_name}!\nCheck-in time: ${new Date(result.check_in_time).toLocaleTimeString()}`,
        [
          {
            text: 'OK',
            onPress: () => {
              loadAttendanceStatus();
            }
          }
        ]
      );
    } catch (error: any) {
      Alert.alert(
        '❌ Check-in Failed',
        error.message || 'Something went wrong. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const startScanning = () => {
    if (attendanceStatus?.today_status === 'present') {
      Alert.alert(
        'Already Checked In',
        'You have already checked in today! Come back tomorrow.',
        [{ text: 'OK' }]
      );
      return;
    }
    setScanning(true);
  };

  const stopScanning = () => {
    setScanning(false);
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Requesting camera permission...</Text>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <Ionicons name="camera-outline" size={64} color={colors.textSecondary} />
        <Text style={styles.errorTitle}>Camera Permission Required</Text>
        <Text style={styles.errorText}>
          Please enable camera access in your device settings to scan QR codes.
        </Text>
        <TouchableOpacity style={styles.scanButton} onPress={requestPermission}>
          <Text style={styles.scanButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (scanning) {
    return (
      <SafeAreaView style={styles.scannerContainer}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          facing="back"
          onBarcodeScanned={handleBarcodeScanned}
        />
        <View style={styles.scannerOverlay}>
          <View style={styles.scannerHeader}>
            <TouchableOpacity style={styles.closeButton} onPress={stopScanning}>
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          </View>

          <View style={styles.scannerFrame}>
            <View style={styles.scannerBox} />
          </View>

          <View style={styles.scannerFooter}>
            <Text style={styles.scannerText}>
              Align QR code within the frame
            </Text>
            {loading && (
              <View style={styles.processingContainer}>
                <ActivityIndicator size="small" color="white" />
                <Text style={styles.processingText}>Processing...</Text>
              </View>
            )}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>QR Check-in</Text>
        <Text style={styles.subtitle}>
          {"Scan your gym's QR code to log your attendance"}
        </Text>
      </View>

      {/* Attendance Status Card */}
      {attendanceStatus && (
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>{"Today's Status:"}</Text>
            <View style={[
              styles.statusBadge,
              attendanceStatus.today_status === 'present' ? styles.presentBadge : styles.absentBadge
            ]}>
              <Text style={styles.statusText}>
                {attendanceStatus.today_status === 'present' ? '✅ Present' : '⭕ Absent'}
              </Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{attendanceStatus.total_visits}</Text>
              <Text style={styles.statLabel}>Total Visits</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{attendanceStatus.current_streak}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>
          </View>
        </View>
      )}

      {/* Scan Button */}
      <TouchableOpacity
        style={[
          styles.scanButton,
          attendanceStatus?.today_status === 'present' && styles.disabledButton
        ]}
        onPress={startScanning}
        disabled={attendanceStatus?.today_status === 'present'}
      >
        <Ionicons
          name="qr-code-outline"
          size={24}
          color={attendanceStatus?.today_status === 'present' ? colors.textSecondary : 'white'}
        />
        <Text style={[
          styles.scanButtonText,
          attendanceStatus?.today_status === 'present' && styles.disabledButtonText
        ]}>
          {attendanceStatus?.today_status === 'present' ? 'Already Checked In' : 'Scan QR Code'}
        </Text>
      </TouchableOpacity>

      {attendanceStatus?.last_checkin && (
        <Text style={styles.lastCheckinText}>
          Last check-in: {new Date(attendanceStatus.last_checkin).toLocaleString()}
        </Text>
      )}
    </SafeAreaView>
  );
}

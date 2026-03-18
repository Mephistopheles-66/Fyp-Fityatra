import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
  Image,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import ApiService from '../../src/services/apiService';
import { Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

interface User {
  id: number; name: string; email: string; role: string;
  age?: number | null; height?: number | null; weight?: number | null;
  profile_image?: string | null;
}
interface AttendanceStats { total_visits: number; current_streak: number; }
interface ProfileSettings { notifications: boolean; }

// ─── Styles factory ──────────────────────────────────────────────────────────
const makeStyles = (C: ThemeColors) => StyleSheet.create({
  container:       { flex: 1, backgroundColor: C.background },
  scrollView:      { flex: 1 },
  loadingContainer:{ flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText:     { ...Typography.body, color: C.textSecondary, marginTop: Spacing.md },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.lg,
  },
  headerTitle: { ...Typography.h1, color: C.textPrimary },
  editButton: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: C.primaryLight, justifyContent: 'center', alignItems: 'center',
  },

  profileCard: {
    backgroundColor: C.surface, borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.xl, marginBottom: Spacing.xl,
    padding: Spacing.xl, alignItems: 'center',
    ...Shadows.md, borderWidth: 1, borderColor: C.border,
  },
  avatarContainer: { position: 'relative', marginBottom: Spacing.lg },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: { width: 80, height: 80, borderRadius: 40 },
  avatarText:  { ...Typography.h1, color: 'white', fontWeight: 'bold' },
  avatarEditButton: {
    position: 'absolute', bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: C.background, borderWidth: 2, borderColor: C.primary,
    justifyContent: 'center', alignItems: 'center',
  },

  profileInfo:      { alignItems: 'center' },
  profileName:      { ...Typography.h2, color: C.textPrimary, marginBottom: Spacing.xs, textAlign: 'center' },
  profileEmail:     { ...Typography.body, color: C.textSecondary, marginBottom: Spacing.md, textAlign: 'center' },
  profileBadge:     {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.primaryLight, borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, gap: Spacing.xs,
  },
  profileBadgeText: { ...Typography.caption, color: C.primary, fontWeight: '600' },

  editContainer: { width: '100%', alignItems: 'center' },
  editInput: {
    ...Typography.h3, color: C.textPrimary,
    borderBottomWidth: 1, borderBottomColor: C.primary,
    paddingVertical: Spacing.sm, marginBottom: Spacing.lg,
    textAlign: 'center', minWidth: 200,
  },
  editActions:      { flexDirection: 'row', gap: Spacing.md },
  cancelButton:     {
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm, borderWidth: 1, borderColor: C.border,
  },
  cancelButtonText: { ...Typography.label, color: C.textSecondary },
  saveButton:       {
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm, backgroundColor: C.primary,
  },
  saveButtonText:   { ...Typography.label, color: 'white', fontWeight: '600' },

  statsGrid:  { flexDirection: 'row', paddingHorizontal: Spacing.xl, marginBottom: Spacing.xl, gap: Spacing.md },
  statCard:   {
    flex: 1, backgroundColor: C.surface, borderRadius: BorderRadius.md,
    padding: Spacing.lg, alignItems: 'center',
    ...Shadows.sm, borderWidth: 1, borderColor: C.border,
  },
  statIcon:   {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: C.primaryLight, justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.md,
  },
  statValue:  { ...Typography.h2, color: C.textPrimary, fontWeight: 'bold', marginBottom: Spacing.xs },
  statLabel:  { ...Typography.bodySmall, color: C.textSecondary, textAlign: 'center' },

  bmiCard: {
    backgroundColor: C.surface, borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.xl, marginBottom: Spacing.xl,
    padding: Spacing.lg, ...Shadows.sm, borderWidth: 1, borderColor: C.border,
  },
  bmiHeader:    { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.md },
  bmiTitle:     { ...Typography.label, color: C.textPrimary, fontWeight: '600' },
  bmiRow:       { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  bmiValue:     { fontSize: 36, fontWeight: 'bold' },
  bmiLabel:     { borderRadius: BorderRadius.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs },
  bmiLabelText: { ...Typography.label, fontWeight: '700' },
  bmiNote:      { ...Typography.bodySmall, color: C.textSecondary },

  settingsSection: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.xl },
  sectionTitle:    { ...Typography.h3, color: C.textPrimary, marginBottom: Spacing.lg },
  settingsCard: {
    backgroundColor: C.surface, borderRadius: BorderRadius.lg,
    ...Shadows.sm, borderWidth: 1, borderColor: C.border, overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: C.border,
  },
  settingLeft:       { flexDirection: 'row', alignItems: 'center', flex: 1 },
  settingIcon:       {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: C.primaryLight, justifyContent: 'center', alignItems: 'center',
    marginRight: Spacing.md,
  },
  settingText:        { flex: 1 },
  settingTitle:       { ...Typography.label, color: C.textPrimary, marginBottom: 2 },
  settingDescription: { ...Typography.bodySmall, color: C.textSecondary },

  toggle:           { width: 50, height: 28, borderRadius: 14, backgroundColor: C.border, padding: 2, justifyContent: 'center' },
  toggleActive:     { backgroundColor: C.primary },
  toggleThumb:      { width: 24, height: 24, borderRadius: 12, backgroundColor: C.surface, alignSelf: 'flex-start' },
  toggleThumbActive:{ alignSelf: 'flex-end' },

  logoutSection: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl },
  logoutButton:  {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.surface, borderRadius: BorderRadius.md,
    padding: Spacing.lg, borderWidth: 1, borderColor: C.error, gap: Spacing.sm,
  },
  logoutButtonText: { ...Typography.label, color: C.error, fontWeight: '600' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: C.background, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: Spacing.xl, paddingBottom: Spacing.xl + 16,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: Spacing.xl,
  },
  modalTitle:    { ...Typography.h3, color: C.textPrimary, fontWeight: '700' },
  pwFieldLabel:  { ...Typography.label, color: C.textSecondary, marginBottom: Spacing.xs, marginTop: Spacing.md },
  pwInput: {
    backgroundColor: C.backgroundSecondary, borderRadius: BorderRadius.md,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    ...Typography.body, color: C.textPrimary,
  },
  pwSaveBtn: {
    backgroundColor: C.primary, borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg, alignItems: 'center', marginTop: Spacing.xl,
  },
  pwSaveBtnText: { ...Typography.label, color: 'white', fontWeight: 'bold' },
});

// ─── Component ───────────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme, profileImage, setProfileImage } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [attendanceStats, setAttendanceStats] = useState<AttendanceStats | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName]     = useState('');
  const [editAge, setEditAge]       = useState('');
  const [editHeight, setEditHeight] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [settings, setSettings]     = useState<ProfileSettings>({ notifications: true });
  const [pwModalVisible, setPwModalVisible] = useState(false);
  const [currentPw, setCurrentPw]   = useState('');
  const [newPw, setNewPw]           = useState('');
  const [confirmPw, setConfirmPw]   = useState('');
  const [pwLoading, setPwLoading]   = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);

  // Animated thumb for dark-mode toggle
  const thumbX = React.useRef(new Animated.Value(isDark ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(thumbX, {
      toValue: isDark ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [isDark, thumbX]);

  useEffect(() => { loadUserData(); }, []);

  const loadUserData = async () => {
    try {
      const [userData, statusData] = await Promise.all([
        ApiService.getProfile(),
        ApiService.getMyAttendanceStatus().catch(() => null),
      ]);
      const u = userData as User;
      setUser(u);
      setAttendanceStats(statusData as AttendanceStats | null);
      setEditName(u.name);
      setEditAge(u.age?.toString() ?? '');
      setEditHeight(u.height?.toString() ?? '');
      setEditWeight(u.weight?.toString() ?? '');
    } catch (e) {
      console.error('Error loading user data:', e);
    } finally {
      setLoading(false);
    }
  };

  // ── Profile picture ─────────────────────────────────────────────────────────
  const handlePickPhoto = () => {
    Alert.alert('Profile Photo', 'Choose a source', [
      { text: 'Camera',        onPress: pickFromCamera  },
      { text: 'Photo Library', onPress: pickFromGallery },
      { text: 'Remove Photo',  onPress: removePhoto, style: 'destructive' },
      { text: 'Cancel',        style: 'cancel' },
    ]);
  };

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photo library.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      await saveProfileImage(result.assets[0].uri);
    }
  };

  const pickFromCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow camera access.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      await saveProfileImage(result.assets[0].uri);
    }
  };

  const removePhoto = async () => {
    setPhotoLoading(true);
    try {
      await setProfileImage(null);
      await ApiService.updateProfile({ profile_image: '' });
    } catch {}
    setPhotoLoading(false);
  };

  const saveProfileImage = async (uri: string) => {
    setPhotoLoading(true);
    try {
      await setProfileImage(uri);
      await ApiService.updateProfile({ profile_image: uri });
    } catch {}
    setPhotoLoading(false);
  };

  // ── Profile save ─────────────────────────────────────────────────────────────
  const handleSaveProfile = async () => {
    try {
      const updated = await ApiService.updateProfile({
        name:   editName.trim() || undefined,
        age:    editAge    ? parseInt(editAge)       : undefined,
        height: editHeight ? parseFloat(editHeight) : undefined,
        weight: editWeight ? parseFloat(editWeight) : undefined,
      });
      setUser(updated as User);
      setEditMode(false);
      Alert.alert('Success', 'Profile updated successfully');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update profile');
    }
  };

  // ── Logout ──────────────────────────────────────────────────────────────────
  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout', style: 'destructive',
        onPress: async () => {
          try { await ApiService.logout(); } catch {}
          finally { router.replace('/'); }
        },
      },
    ]);
  };

  // ── Password change ──────────────────────────────────────────────────────────
  const openPwModal = () => {
    setCurrentPw(''); setNewPw(''); setConfirmPw('');
    setPwModalVisible(true);
  };

  const handleChangePassword = async () => {
    if (!currentPw || !newPw || !confirmPw) { Alert.alert('Error', 'Please fill in all fields.'); return; }
    if (newPw !== confirmPw)                 { Alert.alert('Error', 'New passwords do not match.'); return; }
    if (newPw.length < 6)                   { Alert.alert('Error', 'New password must be at least 6 characters.'); return; }
    try {
      setPwLoading(true);
      await ApiService.changePassword({ current_password: currentPw, new_password: newPw });
      setPwModalVisible(false);
      Alert.alert('Success', 'Password changed successfully.');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to change password.');
    } finally {
      setPwLoading(false);
    }
  };

  // ── BMI ─────────────────────────────────────────────────────────────────────
  const getBMI = () => {
    if (!user?.height || !user?.weight) return null;
    const bmi = user.weight / ((user.height / 100) ** 2);
    let label = 'Normal', color = '#4CAF50';
    if (bmi < 18.5)      { label = 'Underweight'; color = '#2196F3'; }
    else if (bmi >= 30)  { label = 'Obese';       color = '#F44336'; }
    else if (bmi >= 25)  { label = 'Overweight';  color = '#FF9800'; }
    return { value: bmi.toFixed(1), label, color };
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const bmi = getBMI();
  const displayImage = profileImage ?? user?.profile_image ?? null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
          <TouchableOpacity style={styles.editButton} onPress={() => setEditMode(!editMode)}>
            <Ionicons name={editMode ? 'close' : 'create-outline'} size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <TouchableOpacity style={styles.avatar} onPress={handlePickPhoto}>
              {photoLoading ? (
                <ActivityIndicator color="white" />
              ) : displayImage ? (
                <Image source={{ uri: displayImage }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase()}</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.avatarEditButton} onPress={handlePickPhoto}>
              <Ionicons name="camera" size={14} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {editMode ? (
            <View style={styles.editContainer}>
              {(['Full name', 'Age', 'Height (cm)', 'Weight (kg)'] as const).map((ph, i) => (
                <TextInput
                  key={ph}
                  style={[styles.editInput, i > 0 && { marginTop: 8 }]}
                  value={[editName, editAge, editHeight, editWeight][i]}
                  onChangeText={[setEditName, setEditAge, setEditHeight, setEditWeight][i]}
                  placeholder={ph}
                  placeholderTextColor={colors.textLight}
                  keyboardType={i === 0 ? 'default' : 'decimal-pad'}
                />
              ))}
              <View style={styles.editActions}>
                <TouchableOpacity style={styles.cancelButton} onPress={() => { setEditName(user?.name || ''); setEditMode(false); }}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={handleSaveProfile}>
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              {(user?.age || user?.height || user?.weight) && (
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 0, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {user?.age    && <Text style={styles.profileEmail}>Age: {user.age}</Text>}
                  {user?.height && <Text style={styles.profileEmail}>{user.height} cm</Text>}
                  {user?.weight && <Text style={styles.profileEmail}>{user.weight} kg</Text>}
                </View>
              )}
              <View style={styles.profileBadge}>
                <Ionicons name="person-circle-outline" size={16} color={colors.primary} />
                <Text style={styles.profileBadgeText}>{user?.role === 'admin' ? 'Admin' : 'Member'}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Stats */}
        <View style={styles.statsGrid}>
          {[
            { icon: 'calendar-outline', value: attendanceStats?.total_visits ?? 0, label: 'Total Visits' },
            { icon: 'flame-outline',    value: attendanceStats?.current_streak ?? 0, label: 'Day Streak' },
          ].map(s => (
            <View key={s.label} style={styles.statCard}>
              <View style={styles.statIcon}>
                <Ionicons name={s.icon as any} size={24} color={colors.primary} />
              </View>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* BMI */}
        {bmi && (
          <View style={styles.bmiCard}>
            <View style={styles.bmiHeader}>
              <Ionicons name="body-outline" size={20} color={colors.primary} />
              <Text style={styles.bmiTitle}>BMI Index</Text>
            </View>
            <View style={styles.bmiRow}>
              <Text style={[styles.bmiValue, { color: bmi.color }]}>{bmi.value}</Text>
              <View style={[styles.bmiLabel, { backgroundColor: bmi.color + '22' }]}>
                <Text style={[styles.bmiLabelText, { color: bmi.color }]}>{bmi.label}</Text>
              </View>
            </View>
            <Text style={styles.bmiNote}>Based on {user?.height} cm height · {user?.weight} kg weight</Text>
          </View>
        )}

        {/* Settings */}
        <View style={styles.settingsSection}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.settingsCard}>

            {/* Dark mode toggle */}
            <TouchableOpacity style={styles.settingItem} onPress={toggleTheme}>
              <View style={styles.settingLeft}>
                <View style={styles.settingIcon}>
                  <Ionicons name={isDark ? 'moon' : 'sunny-outline'} size={20} color={colors.primary} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingTitle}>{isDark ? 'Dark Mode' : 'Light Mode'}</Text>
                  <Text style={styles.settingDescription}>Toggle app appearance</Text>
                </View>
              </View>
              {/* Animated toggle */}
              <View style={[styles.toggle, isDark && styles.toggleActive]}>
                <Animated.View style={[styles.toggleThumb, {
                  transform: [{ translateX: thumbX.interpolate({ inputRange: [0, 1], outputRange: [0, 22] }) }],
                }]} />
              </View>
            </TouchableOpacity>

            {/* Notifications */}
            <TouchableOpacity style={styles.settingItem} onPress={() => setSettings(p => ({ ...p, notifications: !p.notifications }))}>
              <View style={styles.settingLeft}>
                <View style={styles.settingIcon}>
                  <Ionicons name="notifications-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingTitle}>Notifications</Text>
                  <Text style={styles.settingDescription}>Receive workout reminders</Text>
                </View>
              </View>
              <View style={[styles.toggle, settings.notifications && styles.toggleActive]}>
                <View style={[styles.toggleThumb, settings.notifications && styles.toggleThumbActive]} />
              </View>
            </TouchableOpacity>

            {/* Subscription */}
            <TouchableOpacity style={styles.settingItem} onPress={() => router.push('/(tabs)/subscriptions')}>
              <View style={styles.settingLeft}>
                <View style={styles.settingIcon}>
                  <Ionicons name="card-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingTitle}>Subscription</Text>
                  <Text style={styles.settingDescription}>Manage your membership</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textLight} />
            </TouchableOpacity>

            {/* Leaderboard */}
            <TouchableOpacity style={styles.settingItem} onPress={() => router.push('/(tabs)/leaderboard')}>
              <View style={styles.settingLeft}>
                <View style={styles.settingIcon}>
                  <Ionicons name="trophy-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingTitle}>Leaderboard</Text>
                  <Text style={styles.settingDescription}>View your ranking</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textLight} />
            </TouchableOpacity>

            {/* Change Password */}
            <TouchableOpacity style={styles.settingItem} onPress={openPwModal}>
              <View style={styles.settingLeft}>
                <View style={styles.settingIcon}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingTitle}>Change Password</Text>
                  <Text style={styles.settingDescription}>Update your account password</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textLight} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout */}
        <View style={styles.logoutSection}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
            <Ionicons name="log-out-outline" size={20} color={colors.error} />
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Change Password Modal */}
      <Modal visible={pwModalVisible} animationType="slide" transparent onRequestClose={() => setPwModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setPwModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            {[
              { label: 'Current Password',     val: currentPw,  set: setCurrentPw },
              { label: 'New Password',          val: newPw,      set: setNewPw },
              { label: 'Confirm New Password',  val: confirmPw,  set: setConfirmPw },
            ].map(f => (
              <React.Fragment key={f.label}>
                <Text style={styles.pwFieldLabel}>{f.label}</Text>
                <TextInput
                  style={styles.pwInput} value={f.val} onChangeText={f.set}
                  secureTextEntry placeholder={`Enter ${f.label.toLowerCase()}`}
                  placeholderTextColor={colors.textLight}
                />
              </React.Fragment>
            ))}
            <TouchableOpacity style={[styles.pwSaveBtn, pwLoading && { opacity: 0.6 }]} onPress={handleChangePassword} disabled={pwLoading}>
              {pwLoading
                ? <ActivityIndicator color="white" size="small" />
                : <Text style={styles.pwSaveBtnText}>Update Password</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

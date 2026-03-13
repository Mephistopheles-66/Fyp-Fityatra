import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, TextInput, Alert, RefreshControl, Modal,
  Animated, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import ApiService from '../../src/services/apiService';

const { width: SW } = Dimensions.get('window');

// ── Types ─────────────────────────────────────────────────────
interface Workout {
  id: number; user_id: number; exercise_name: string;
  sets: number | null; reps: number | null;
  duration_minutes: number | null; calories_burned: number | null;
  created_at: string;
}
interface WorkoutForm {
  exercise_name: string; sets: string; reps: string;
  duration_minutes: string; calories_burned: string;
}
interface Exercise {
  id: string; name: string;
  category: 'chest' | 'legs' | 'core' | 'cardio' | 'arms' | 'back';
  muscles: string; sets: number; reps: number; restSeconds: number;
  calories: number; difficulty: 'beginner' | 'intermediate' | 'advanced';
  color: string; description: string; instructions: string[];
  animationType: string;
}
interface WorkoutProgram {
  id: string; name: string; description: string; duration: string;
  exerciseIds: string[]; difficulty: 'beginner' | 'intermediate' | 'advanced';
  calories: number; gradient: [string, string];
}
interface ActiveState {
  exercises: Exercise[]; currentIndex: number; currentSet: number;
  isResting: boolean; restLeft: number; done: boolean;
}

// ── Exercise Data ──────────────────────────────────────────────
const EXERCISES: Exercise[] = [
  {
    id: 'push-up', name: 'Push-Up', category: 'chest',
    muscles: 'Chest · Triceps · Shoulders', sets: 3, reps: 15, restSeconds: 60,
    calories: 50, difficulty: 'beginner', color: '#EF4444',
    description: 'Classic upper body exercise targeting chest, triceps and anterior deltoids.',
    instructions: ['Hands shoulder-width apart, body in a straight line', 'Lower chest to just above floor', 'Push up fully extending arms', 'Keep core braced throughout'],
    animationType: 'push-up',
  },
  {
    id: 'squat', name: 'Squat', category: 'legs',
    muscles: 'Quads · Glutes · Hamstrings', sets: 3, reps: 20, restSeconds: 90,
    calories: 60, difficulty: 'beginner', color: '#8B5CF6',
    description: 'Fundamental lower body movement building leg strength and mass.',
    instructions: ['Feet shoulder-width, toes slightly out', 'Brace core, chest tall', 'Lower until thighs are parallel to floor', 'Drive through heels to stand'],
    animationType: 'squat',
  },
  {
    id: 'jumping-jacks', name: 'Jumping Jacks', category: 'cardio',
    muscles: 'Full Body · Cardio', sets: 3, reps: 30, restSeconds: 45,
    calories: 70, difficulty: 'beginner', color: '#F59E0B',
    description: 'Classic cardio to elevate heart rate and warm up the full body.',
    instructions: ['Start feet together, arms at sides', 'Jump and spread legs, raise arms overhead', 'Jump back to start', 'Maintain a steady rhythmic pace'],
    animationType: 'jumping-jacks',
  },
  {
    id: 'plank', name: 'Plank', category: 'core',
    muscles: 'Core · Shoulders · Glutes', sets: 3, reps: 1, restSeconds: 60,
    calories: 30, difficulty: 'beginner', color: '#06B6D4',
    description: 'Isometric core hold that builds stability and endurance.',
    instructions: ['Forearms on floor, elbows under shoulders', 'Body in straight line, hips level', 'Squeeze abs and glutes', 'Hold 30–60 seconds, breathe steadily'],
    animationType: 'plank',
  },
  {
    id: 'bicep-curl', name: 'Bicep Curl', category: 'arms',
    muscles: 'Biceps · Forearms', sets: 3, reps: 12, restSeconds: 60,
    calories: 40, difficulty: 'beginner', color: '#10B981',
    description: 'Isolation exercise to build bicep size and strength.',
    instructions: ['Stand with dumbbells at sides, palms forward', 'Keep elbows tucked to sides', 'Curl to shoulder height', 'Slowly lower back to start'],
    animationType: 'bicep-curl',
  },
  {
    id: 'lunge', name: 'Lunge', category: 'legs',
    muscles: 'Quads · Glutes · Balance', sets: 3, reps: 12, restSeconds: 60,
    calories: 55, difficulty: 'beginner', color: '#EC4899',
    description: 'Unilateral leg exercise improving balance and strength.',
    instructions: ['Step forward 2–3 feet', 'Lower back knee toward floor', 'Front thigh parallel to ground', 'Push off front foot, alternate legs'],
    animationType: 'lunge',
  },
  {
    id: 'burpee', name: 'Burpee', category: 'cardio',
    muscles: 'Full Body · Explosive', sets: 3, reps: 10, restSeconds: 90,
    calories: 100, difficulty: 'intermediate', color: '#F97316',
    description: 'Ultimate full-body conditioning that burns maximum calories.',
    instructions: ['Squat down, place hands on floor', 'Jump feet back to plank', 'Do a push-up (optional)', 'Jump up explosively with arms overhead'],
    animationType: 'burpee',
  },
  {
    id: 'mountain-climber', name: 'Mountain Climber', category: 'core',
    muscles: 'Core · Shoulders · Hip Flexors', sets: 3, reps: 20, restSeconds: 45,
    calories: 65, difficulty: 'intermediate', color: '#6366F1',
    description: 'Dynamic core exercise that elevates heart rate simultaneously.',
    instructions: ['High plank position', 'Drive right knee to chest', 'Quickly switch to left knee', 'Alternate rapidly, hips level'],
    animationType: 'mountain-climber',
  },
  {
    id: 'deadlift', name: 'Deadlift', category: 'back',
    muscles: 'Hamstrings · Glutes · Lower Back', sets: 4, reps: 10, restSeconds: 90,
    calories: 80, difficulty: 'intermediate', color: '#78716C',
    description: 'Hinge pattern that builds posterior chain strength.',
    instructions: ['Feet hip-width, soft knees', 'Hinge at hips, pushing them back', 'Lower with straight back', 'Drive hips forward to stand'],
    animationType: 'deadlift',
  },
  {
    id: 'crunch', name: 'Crunch', category: 'core',
    muscles: 'Abs · Core', sets: 3, reps: 25, restSeconds: 45,
    calories: 35, difficulty: 'beginner', color: '#14B8A6',
    description: 'Classic abdominal exercise for core strength.',
    instructions: ['Lie on back, knees bent, feet flat', 'Hands lightly behind head', 'Curl upper body forward squeezing abs', 'Lower with control'],
    animationType: 'crunch',
  },
  {
    id: 'pull-up', name: 'Pull-Up', category: 'back',
    muscles: 'Lats · Biceps · Rear Delts', sets: 3, reps: 8, restSeconds: 90,
    calories: 60, difficulty: 'advanced', color: '#DC2626',
    description: 'Gold standard of upper body pulling strength.',
    instructions: ['Grip bar wider than shoulders, palms away', 'Hang with arms fully extended', 'Pull chest to bar, elbows drive down', 'Lower slowly to full hang'],
    animationType: 'pull-up',
  },
  {
    id: 'shoulder-press', name: 'Shoulder Press', category: 'arms',
    muscles: 'Shoulders · Triceps · Traps', sets: 3, reps: 12, restSeconds: 60,
    calories: 50, difficulty: 'intermediate', color: '#7C3AED',
    description: 'Overhead press for shoulder mass and strength.',
    instructions: ['Dumbbells at shoulder height, elbows at 90°', 'Brace core, back straight', 'Press overhead until arms extended', 'Lower slowly to start'],
    animationType: 'shoulder-press',
  },
];

const PROGRAMS: WorkoutProgram[] = [
  { id: 'beginner', name: 'Beginner Full Body', description: 'Perfect starting point', duration: '25 min', exerciseIds: ['push-up', 'squat', 'plank', 'lunge', 'crunch'], difficulty: 'beginner', calories: 200, gradient: ['#1DB954', '#128C3A'] },
  { id: 'hiit', name: 'HIIT Cardio Blast', description: 'High intensity fat burn', duration: '20 min', exerciseIds: ['jumping-jacks', 'burpee', 'mountain-climber', 'jumping-jacks', 'burpee'], difficulty: 'intermediate', calories: 350, gradient: ['#F97316', '#EF4444'] },
  { id: 'strength', name: 'Strength Builder', description: 'Build muscle & power', duration: '40 min', exerciseIds: ['deadlift', 'pull-up', 'shoulder-press', 'bicep-curl', 'push-up'], difficulty: 'advanced', calories: 280, gradient: ['#6366F1', '#8B5CF6'] },
  { id: 'core', name: 'Core Blast', description: 'Abs and stability', duration: '15 min', exerciseIds: ['plank', 'crunch', 'mountain-climber', 'plank', 'crunch'], difficulty: 'intermediate', calories: 150, gradient: ['#06B6D4', '#0EA5E9'] },
];

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'chest', label: 'Chest' },
  { id: 'legs', label: 'Legs' },
  { id: 'core', label: 'Core' },
  { id: 'cardio', label: 'Cardio' },
  { id: 'arms', label: 'Arms' },
  { id: 'back', label: 'Back' },
];

// ── Stick Figure Animation ─────────────────────────────────────
const StickFigure = ({ type, color, size = 110, active = true }: {
  type: string; color: string; size?: number; active?: boolean;
}) => {
  const a = useRef(new Animated.Value(0)).current;
  const a2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) return;
    const dur: Record<string, number> = {
      'push-up': 700, 'squat': 800, 'jumping-jacks': 400,
      'plank': 2000, 'bicep-curl': 600, 'lunge': 800,
      'burpee': 500, 'mountain-climber': 350, 'deadlift': 900,
      'crunch': 700, 'pull-up': 900, 'shoulder-press': 700,
    };
    const d = dur[type] || 700;
    const loop1 = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: d, useNativeDriver: true }),
      Animated.timing(a, { toValue: 0, duration: d, useNativeDriver: true }),
    ]));
    const loop2 = Animated.loop(Animated.sequence([
      Animated.timing(a2, { toValue: 1, duration: d, useNativeDriver: true }),
      Animated.timing(a2, { toValue: 0, duration: d, useNativeDriver: true }),
    ]));
    loop1.start();
    setTimeout(() => loop2.start(), d / 2);
    return () => { loop1.stop(); loop2.stop(); };
  }, [type, active, a, a2]);

  const s = size / 110;
  const HEAD = Math.round(18 * s);
  const TORSO = Math.round(28 * s);
  const ARM_H = Math.round(22 * s);
  const LEG_H = Math.round(26 * s);
  const LIMB_W = Math.max(3, Math.round(4 * s));
  const CX = size / 2;

  // Per-exercise interpolations
  type AnimVal = Animated.AnimatedInterpolation<string | number> | string | number;
  let bodyY: AnimVal = 0;
  let bodyRot: AnimVal = '0deg';
  let lArmRot: AnimVal = '-20deg';
  let rArmRot: AnimVal = '20deg';
  let lLegRot: AnimVal = '-10deg';
  let rLegRot: AnimVal = '10deg';

  switch (type) {
    case 'push-up':
      bodyY = a.interpolate({ inputRange: [0, 1], outputRange: [0, 13 * s] });
      lArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', '-12deg'] });
      rArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['30deg', '12deg'] });
      lLegRot = '-8deg'; rLegRot = '8deg';
      break;
    case 'squat':
      bodyY = a.interpolate({ inputRange: [0, 1], outputRange: [0, 18 * s] });
      lArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-20deg', '-50deg'] });
      rArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['20deg', '50deg'] });
      lLegRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '-38deg'] });
      rLegRot = a.interpolate({ inputRange: [0, 1], outputRange: ['10deg', '38deg'] });
      break;
    case 'jumping-jacks':
      bodyY = a.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -9 * s, 0] });
      lArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-15deg', '-85deg'] });
      rArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['15deg', '85deg'] });
      lLegRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '-28deg'] });
      rLegRot = a.interpolate({ inputRange: [0, 1], outputRange: ['8deg', '28deg'] });
      break;
    case 'plank':
      bodyRot = a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '2deg'] });
      lArmRot = '-45deg'; rArmRot = '45deg';
      lLegRot = '-5deg'; rLegRot = '5deg';
      break;
    case 'bicep-curl':
      lArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '-110deg'] });
      rArmRot = a2.interpolate({ inputRange: [0, 1], outputRange: ['10deg', '110deg'] });
      lLegRot = '-8deg'; rLegRot = '8deg';
      break;
    case 'lunge':
      bodyY = a.interpolate({ inputRange: [0, 1], outputRange: [0, 10 * s] });
      lArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-20deg', '-35deg'] });
      rArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['20deg', '40deg'] });
      lLegRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '-42deg'] });
      rLegRot = a.interpolate({ inputRange: [0, 1], outputRange: ['12deg', '5deg'] });
      break;
    case 'burpee':
      bodyY = a.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: [0, 16 * s, -12 * s, 0] });
      lArmRot = a.interpolate({ inputRange: [0, 0.35, 1], outputRange: ['-20deg', '-70deg', '-140deg'] });
      rArmRot = a.interpolate({ inputRange: [0, 0.35, 1], outputRange: ['20deg', '70deg', '140deg'] });
      lLegRot = a.interpolate({ inputRange: [0, 0.35, 1], outputRange: ['-10deg', '-38deg', '-10deg'] });
      rLegRot = a.interpolate({ inputRange: [0, 0.35, 1], outputRange: ['10deg', '38deg', '10deg'] });
      break;
    case 'mountain-climber':
      lArmRot = '-45deg'; rArmRot = '45deg';
      lLegRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '-55deg'] });
      rLegRot = a2.interpolate({ inputRange: [0, 1], outputRange: ['12deg', '55deg'] });
      break;
    case 'deadlift':
      bodyRot = a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '30deg'] });
      lArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '-5deg'] });
      rArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['10deg', '5deg'] });
      lLegRot = '-8deg'; rLegRot = '8deg';
      break;
    case 'crunch':
      bodyRot = a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-22deg'] });
      bodyY = a.interpolate({ inputRange: [0, 1], outputRange: [0, -8 * s] });
      lArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-20deg', '-55deg'] });
      rArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['20deg', '55deg'] });
      lLegRot = '-5deg'; rLegRot = '5deg';
      break;
    case 'pull-up':
      bodyY = a.interpolate({ inputRange: [0, 1], outputRange: [0, -18 * s] });
      lArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-85deg', '-70deg'] });
      rArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['85deg', '70deg'] });
      lLegRot = '-8deg'; rLegRot = '8deg';
      break;
    case 'shoulder-press':
      lArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['-65deg', '-158deg'] });
      rArmRot = a.interpolate({ inputRange: [0, 1], outputRange: ['65deg', '158deg'] });
      lLegRot = '-8deg'; rLegRot = '8deg';
      break;
  }

  // Shoulder Y position (relative to torso top)
  const shoulderY = Math.round(4 * s);
  // Hip Y position (relative to torso top)
  const hipY = TORSO - Math.round(2 * s);
  // Torso top Y (below head + gap)
  const torsoTopY = HEAD + Math.round(4 * s);
  // Arm left X: left of torso minus arm width minus gap
  const armLeftX = CX - LIMB_W / 2 - Math.round(8 * s);
  const armRightX = CX + LIMB_W / 2 + Math.round(4 * s);
  const legLeftX = CX - LIMB_W - Math.round(3 * s);
  const legRightX = CX + Math.round(3 * s);

  return (
    <Animated.View style={{ width: size, height: size + 20, transform: [{ translateY: bodyY as any }] }}>
      {/* Head */}
      <View style={{
        position: 'absolute', left: CX - HEAD / 2, top: 0,
        width: HEAD, height: HEAD, borderRadius: HEAD / 2,
        backgroundColor: color, opacity: 0.9,
      }} />
      {/* Torso */}
      <Animated.View style={{
        position: 'absolute',
        left: CX - LIMB_W / 2,
        top: torsoTopY,
        width: LIMB_W, height: TORSO,
        backgroundColor: color,
        borderRadius: LIMB_W / 2,
        transform: [{ rotate: bodyRot as any }],
      }} />
      {/* Left Arm */}
      <Animated.View style={{
        position: 'absolute',
        left: armLeftX, top: torsoTopY + shoulderY,
        width: LIMB_W, height: ARM_H,
        backgroundColor: color, borderRadius: LIMB_W / 2,
        transform: [
          { translateY: -(ARM_H / 2) },
          { rotate: lArmRot as any },
          { translateY: ARM_H / 2 },
        ],
      }} />
      {/* Right Arm */}
      <Animated.View style={{
        position: 'absolute',
        left: armRightX, top: torsoTopY + shoulderY,
        width: LIMB_W, height: ARM_H,
        backgroundColor: color, borderRadius: LIMB_W / 2,
        transform: [
          { translateY: -(ARM_H / 2) },
          { rotate: rArmRot as any },
          { translateY: ARM_H / 2 },
        ],
      }} />
      {/* Left Leg */}
      <Animated.View style={{
        position: 'absolute',
        left: legLeftX, top: torsoTopY + hipY,
        width: LIMB_W, height: LEG_H,
        backgroundColor: color, borderRadius: LIMB_W / 2,
        transform: [
          { translateY: -(LEG_H / 2) },
          { rotate: lLegRot as any },
          { translateY: LEG_H / 2 },
        ],
      }} />
      {/* Right Leg */}
      <Animated.View style={{
        position: 'absolute',
        left: legRightX, top: torsoTopY + hipY,
        width: LIMB_W, height: LEG_H,
        backgroundColor: color, borderRadius: LIMB_W / 2,
        transform: [
          { translateY: -(LEG_H / 2) },
          { rotate: rLegRot as any },
          { translateY: LEG_H / 2 },
        ],
      }} />
    </Animated.View>
  );
};

// ── Difficulty Badge ───────────────────────────────────────────
const DiffBadge = ({ level }: { level: string }) => {
  const c = level === 'beginner' ? '#10B981' : level === 'intermediate' ? '#F59E0B' : '#EF4444';
  return (
    <View style={{ backgroundColor: c + '22', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ color: c, fontSize: 10, fontWeight: '600', textTransform: 'capitalize' }}>{level}</Text>
    </View>
  );
};

// ── Rest Timer ─────────────────────────────────────────────────
const RestTimer = ({ seconds, onDone }: { seconds: number; onDone: () => void }) => {
  const { colors } = useTheme();
  const [left, setLeft] = useState(seconds);
  const prog = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const interval = setInterval(() => {
      setLeft(prev => {
        if (prev <= 1) { clearInterval(interval); onDone(); return 0; }
        return prev - 1;
      });
    }, 1000);
    Animated.timing(prog, { toValue: 0, duration: seconds * 1000, useNativeDriver: false }).start();
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const width = prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={{ alignItems: 'center', paddingVertical: 24 }}>
      <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 12 }}>Rest</Text>
      <Text style={{ fontSize: 64, fontWeight: 'bold', color: colors.primary }}>{left}</Text>
      <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 16 }}>seconds</Text>
      <View style={{ width: SW - 80, height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' }}>
        <Animated.View style={{ height: 6, backgroundColor: colors.primary, width, borderRadius: 3 }} />
      </View>
    </View>
  );
};

// ── Active Workout Modal ───────────────────────────────────────
const ActiveWorkoutModal = ({ visible, state, onNext, onPrev, onClose, onSetDone }:
  { visible: boolean; state: ActiveState; onNext: () => void; onPrev: () => void; onClose: () => void; onSetDone: () => void }) => {

  const ex = state.exercises[state.currentIndex];
  const progAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progAnim, {
      toValue: (state.currentIndex + 1) / state.exercises.length,
      duration: 400, useNativeDriver: false,
    }).start();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentIndex]);

  const progWidth = progAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  if (!ex) return null;

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#0F172A' }}>
        {/* Top bar */}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 }}>
          <TouchableOpacity onPress={onClose} style={{ padding: 8 }}>
            <Ionicons name="close" size={24} color="#94A3B8" />
          </TouchableOpacity>
          <View style={{ flex: 1, marginHorizontal: 16 }}>
            <View style={{ height: 4, backgroundColor: '#1E293B', borderRadius: 2, overflow: 'hidden' }}>
              <Animated.View style={{ height: 4, backgroundColor: '#1DB954', width: progWidth, borderRadius: 2 }} />
            </View>
            <Text style={{ color: '#64748B', fontSize: 11, marginTop: 4 }}>
              {state.currentIndex + 1} / {state.exercises.length}
            </Text>
          </View>
          <Text style={{ color: '#64748B', fontSize: 13 }}>{ex.calories} cal</Text>
        </View>

        <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }} showsVerticalScrollIndicator={false}>
          {state.done ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 64 }}>🎉</Text>
              <Text style={{ color: '#F1F5F9', fontSize: 28, fontWeight: 'bold', marginTop: 16 }}>Workout Done!</Text>
              <Text style={{ color: '#64748B', fontSize: 15, marginTop: 8 }}>Great work. Keep it up.</Text>
              <TouchableOpacity
                onPress={onClose}
                style={{ marginTop: 40, backgroundColor: '#1DB954', borderRadius: 16, paddingVertical: 16, paddingHorizontal: 48 }}>
                <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>Finish</Text>
              </TouchableOpacity>
            </View>
          ) : state.isResting ? (
            <View style={{ alignItems: 'center', paddingTop: 40 }}>
              <Text style={{ color: '#94A3B8', fontSize: 16, marginBottom: 4 }}>Up Next</Text>
              <Text style={{ color: '#F1F5F9', fontSize: 22, fontWeight: 'bold', marginBottom: 32 }}>{ex.name}</Text>
              <RestTimer seconds={state.restLeft} onDone={onNext} />
              <TouchableOpacity
                onPress={onNext}
                style={{ marginTop: 24, backgroundColor: '#1DB954', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 40 }}>
                <Text style={{ color: 'white', fontWeight: '600', fontSize: 15 }}>Skip Rest</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Exercise name */}
              <Text style={{ color: '#94A3B8', fontSize: 13, textAlign: 'center' }}>
                Exercise {state.currentIndex + 1}
              </Text>
              <Text style={{ color: '#F1F5F9', fontSize: 26, fontWeight: 'bold', textAlign: 'center', marginTop: 4, marginBottom: 8 }}>
                {ex.name}
              </Text>
              <Text style={{ color: '#64748B', fontSize: 13, textAlign: 'center', marginBottom: 24 }}>{ex.muscles}</Text>

              {/* Animation */}
              <View style={{ alignItems: 'center', justifyContent: 'center', height: 170, marginBottom: 24 }}>
                <View style={{
                  width: 150, height: 150, borderRadius: 75,
                  backgroundColor: ex.color + '18',
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <StickFigure type={ex.animationType} color={ex.color} size={110} active />
                </View>
              </View>

              {/* Set info */}
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20, marginBottom: 28 }}>
                <View style={{ alignItems: 'center', backgroundColor: '#1E293B', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 20 }}>
                  <Text style={{ color: '#1DB954', fontSize: 28, fontWeight: 'bold' }}>{state.currentSet}</Text>
                  <Text style={{ color: '#64748B', fontSize: 12 }}>of {ex.sets} sets</Text>
                </View>
                <View style={{ alignItems: 'center', backgroundColor: '#1E293B', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 20 }}>
                  <Text style={{ color: '#F1F5F9', fontSize: 28, fontWeight: 'bold' }}>
                    {ex.reps === 1 ? '30s' : ex.reps}
                  </Text>
                  <Text style={{ color: '#64748B', fontSize: 12 }}>{ex.reps === 1 ? 'hold' : 'reps'}</Text>
                </View>
              </View>

              {/* Instructions */}
              <View style={{ backgroundColor: '#1E293B', borderRadius: 16, padding: 16, marginBottom: 28 }}>
                {ex.instructions.map((inst, i) => (
                  <View key={i} style={{ flexDirection: 'row', marginBottom: i < ex.instructions.length - 1 ? 10 : 0 }}>
                    <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: ex.color + '33', alignItems: 'center', justifyContent: 'center', marginRight: 10, marginTop: 1 }}>
                      <Text style={{ color: ex.color, fontSize: 11, fontWeight: 'bold' }}>{i + 1}</Text>
                    </View>
                    <Text style={{ color: '#CBD5E1', fontSize: 13, flex: 1, lineHeight: 20 }}>{inst}</Text>
                  </View>
                ))}
              </View>

              {/* Set complete button */}
              <TouchableOpacity
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); onSetDone(); }}
                style={{ backgroundColor: ex.color, borderRadius: 18, paddingVertical: 18, alignItems: 'center', marginBottom: 12 }}>
                <Text style={{ color: 'white', fontSize: 17, fontWeight: 'bold' }}>
                  {state.currentSet < ex.sets ? `Set ${state.currentSet} Done ✓` : 'Next Exercise →'}
                </Text>
              </TouchableOpacity>

              {/* Prev / skip */}
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity
                  onPress={onPrev}
                  disabled={state.currentIndex === 0 && state.currentSet === 1}
                  style={{ flex: 1, backgroundColor: '#1E293B', borderRadius: 14, paddingVertical: 14, alignItems: 'center' }}>
                  <Text style={{ color: '#64748B', fontSize: 14 }}>← Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={onNext}
                  style={{ flex: 1, backgroundColor: '#1E293B', borderRadius: 14, paddingVertical: 14, alignItems: 'center' }}>
                  <Text style={{ color: '#64748B', fontSize: 14 }}>Skip →</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

// ── Exercise Detail Modal ──────────────────────────────────────
const ExerciseDetailModal = ({ exercise, visible, onClose, onLog, onStart }:
  { exercise: Exercise | null; visible: boolean; onClose: () => void; onLog: () => void; onStart: () => void }) => {
  const { colors } = useTheme();
  if (!exercise) return null;
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingBottom: 40, maxHeight: '92%' }}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Header gradient area */}
            <LinearGradient
              colors={[exercise.color + '33', colors.background]}
              style={{ borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, paddingBottom: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <DiffBadge level={exercise.difficulty} />
                  <Text style={{ ...Typography.h2, color: colors.textPrimary, marginTop: 8 }}>{exercise.name}</Text>
                  <Text style={{ ...Typography.body, color: colors.textSecondary, marginTop: 4 }}>{exercise.muscles}</Text>
                </View>
                <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
                  <Ionicons name="close" size={24} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Big animation */}
              <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                <View style={{
                  width: 160, height: 160, borderRadius: 80,
                  backgroundColor: exercise.color + '18',
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <StickFigure type={exercise.animationType} color={exercise.color} size={120} active={visible} />
                </View>
              </View>

              {/* Stats chips */}
              <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center' }}>
                {[
                  { label: 'Sets', val: exercise.sets },
                  { label: 'Reps', val: exercise.reps === 1 ? '30s' : exercise.reps },
                  { label: 'Cal', val: `~${exercise.calories}` },
                  { label: 'Rest', val: `${exercise.restSeconds}s` },
                ].map(chip => (
                  <View key={chip.label} style={{ backgroundColor: exercise.color + '22', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center' }}>
                    <Text style={{ color: exercise.color, fontSize: 16, fontWeight: 'bold' }}>{chip.val}</Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 11 }}>{chip.label}</Text>
                  </View>
                ))}
              </View>
            </LinearGradient>

            {/* Description */}
            <View style={{ paddingHorizontal: 24, paddingBottom: 8 }}>
              <Text style={{ ...Typography.body, color: colors.textSecondary, lineHeight: 22 }}>{exercise.description}</Text>

              {/* Instructions */}
              <Text style={{ ...Typography.h4, color: colors.textPrimary, marginTop: 20, marginBottom: 12 }}>How to do it</Text>
              {exercise.instructions.map((inst, i) => (
                <View key={i} style={{ flexDirection: 'row', marginBottom: 12 }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: exercise.color, alignItems: 'center', justifyContent: 'center', marginRight: 12, marginTop: 1 }}>
                    <Text style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>{i + 1}</Text>
                  </View>
                  <Text style={{ color: colors.textPrimary, fontSize: 14, flex: 1, lineHeight: 22 }}>{inst}</Text>
                </View>
              ))}
            </View>
          </ScrollView>

          {/* Buttons */}
          <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 24, paddingTop: 16 }}>
            <TouchableOpacity
              onPress={onLog}
              style={{ flex: 1, borderRadius: 16, paddingVertical: 16, alignItems: 'center', borderWidth: 2, borderColor: colors.primary }}>
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 15 }}>Log Exercise</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onStart}
              style={{ flex: 1, borderRadius: 16, paddingVertical: 16, alignItems: 'center', backgroundColor: exercise.color }}>
              <Text style={{ color: 'white', fontWeight: '700', fontSize: 15 }}>Start Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// ── Main Screen ────────────────────────────────────────────────
const EMPTY_FORM: WorkoutForm = { exercise_name: '', sets: '', reps: '', duration_minutes: '', calories_burned: '' };

export default function WorkoutsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'programs' | 'exercises' | 'history'>('programs');
  const [category, setCategory] = useState('all');

  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);

  const [activeWorkout, setActiveWorkout] = useState<ActiveState | null>(null);
  const [workoutVisible, setWorkoutVisible] = useState(false);

  const [logVisible, setLogVisible] = useState(false);
  const [form, setForm] = useState<WorkoutForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchWorkouts = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true); else setLoading(true);
      const data = await ApiService.getWorkouts(50) as Workout[];
      setWorkouts(data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { fetchWorkouts(); }, []);

  // ── Active workout logic ─────────────────────────────────────
  const startProgram = (program: WorkoutProgram) => {
    const exercises = program.exerciseIds
      .map(id => EXERCISES.find(e => e.id === id))
      .filter(Boolean) as Exercise[];
    setActiveWorkout({ exercises, currentIndex: 0, currentSet: 1, isResting: false, restLeft: 0, done: false });
    setWorkoutVisible(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const startExercise = (exercise: Exercise) => {
    setDetailVisible(false);
    setActiveWorkout({ exercises: [exercise], currentIndex: 0, currentSet: 1, isResting: false, restLeft: 0, done: false });
    setWorkoutVisible(true);
  };

  const handleSetDone = () => {
    if (!activeWorkout) return;
    const ex = activeWorkout.exercises[activeWorkout.currentIndex];
    if (activeWorkout.currentSet < ex.sets) {
      // More sets - start rest
      setActiveWorkout(prev => prev ? { ...prev, currentSet: prev.currentSet + 1, isResting: true, restLeft: ex.restSeconds } : null);
    } else {
      // Last set - move to next exercise
      if (activeWorkout.currentIndex >= activeWorkout.exercises.length - 1) {
        setActiveWorkout(prev => prev ? { ...prev, done: true } : null);
      } else {
        setActiveWorkout(prev => prev ? { ...prev, currentIndex: prev.currentIndex + 1, currentSet: 1, isResting: true, restLeft: ex.restSeconds } : null);
      }
    }
  };

  const handleRestDone = () => {
    setActiveWorkout(prev => prev ? { ...prev, isResting: false } : null);
  };

  const handleNextEx = () => {
    if (!activeWorkout) return;
    if (activeWorkout.isResting) { handleRestDone(); return; }
    if (activeWorkout.currentIndex >= activeWorkout.exercises.length - 1) {
      setActiveWorkout(prev => prev ? { ...prev, done: true } : null);
    } else {
      setActiveWorkout(prev => prev ? { ...prev, currentIndex: prev.currentIndex + 1, currentSet: 1, isResting: false } : null);
    }
  };

  const handlePrevEx = () => {
    if (!activeWorkout || (activeWorkout.currentIndex === 0 && activeWorkout.currentSet === 1)) return;
    if (activeWorkout.currentSet > 1) {
      setActiveWorkout(prev => prev ? { ...prev, currentSet: prev.currentSet - 1, isResting: false } : null);
    } else {
      setActiveWorkout(prev => prev ? { ...prev, currentIndex: prev.currentIndex - 1, currentSet: 1, isResting: false } : null);
    }
  };

  // ── Log workout modal ────────────────────────────────────────
  const openLogWithExercise = (ex: Exercise) => {
    setForm({ exercise_name: ex.name, sets: String(ex.sets), reps: String(ex.reps), duration_minutes: '', calories_burned: String(ex.calories) });
    setEditingId(null);
    setDetailVisible(false);
    setLogVisible(true);
  };

  const openEditModal = (w: Workout) => {
    setForm({ exercise_name: w.exercise_name, sets: w.sets?.toString() ?? '', reps: w.reps?.toString() ?? '', duration_minutes: w.duration_minutes?.toString() ?? '', calories_burned: w.calories_burned?.toString() ?? '' });
    setEditingId(w.id);
    setLogVisible(true);
  };

  const handleSave = async () => {
    if (!form.exercise_name.trim()) { Alert.alert('Validation', 'Exercise name is required.'); return; }
    try {
      setSaving(true);
      const payload = {
        exercise_name: form.exercise_name.trim(),
        sets: form.sets ? parseInt(form.sets) : undefined,
        reps: form.reps ? parseInt(form.reps) : undefined,
        duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : undefined,
        calories_burned: form.calories_burned ? parseFloat(form.calories_burned) : undefined,
      };
      if (editingId) { await ApiService.updateWorkout(editingId, payload); }
      else { await ApiService.createWorkout(payload); }
      setLogVisible(false); setForm(EMPTY_FORM); setEditingId(null);
      fetchWorkouts();
    } catch (err: any) { Alert.alert('Error', err.message || 'Failed to save.'); }
    finally { setSaving(false); }
  };

  const handleDelete = (workout: Workout) => {
    Alert.alert('Delete Workout', `Remove "${workout.exercise_name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await ApiService.deleteWorkout(workout.id); fetchWorkouts(); } },
    ]);
  };

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const filteredExercises = category === 'all' ? EXERCISES : EXERCISES.filter(e => e.category === category);

  const totalCal = workouts.reduce((s, w) => s + (w.calories_burned ?? 0), 0);
  const totalMins = workouts.reduce((s, w) => s + (w.duration_minutes ?? 0), 0);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Workouts</Text>
          <Text style={styles.headerSubtitle}>{workouts.length} logged · {totalCal.toFixed(0)} cal burned</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => { setForm(EMPTY_FORM); setEditingId(null); setLogVisible(true); }}>
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {([['programs', 'Programs'], ['exercises', 'Exercises'], ['history', 'History']] as const).map(([id, label]) => (
          <TouchableOpacity key={id} style={[styles.tab, activeTab === id && styles.tabActive]} onPress={() => setActiveTab(id)}>
            <Text style={[styles.tabText, activeTab === id && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchWorkouts(true)} tintColor={colors.primary} />}
      >
        {/* ── Programs Tab ── */}
        {activeTab === 'programs' && (
          <View style={{ padding: Spacing.xl }}>
            <Text style={styles.sectionTitle}>Workout Programs</Text>
            <Text style={styles.sectionSub}>Tap a program to start a guided session</Text>

            {PROGRAMS.map(prog => {
              const exercises = prog.exerciseIds.map(id => EXERCISES.find(e => e.id === id)).filter(Boolean) as Exercise[];
              return (
                <TouchableOpacity key={prog.id} style={styles.programCard} onPress={() => startProgram(prog)} activeOpacity={0.9}>
                  <LinearGradient colors={prog.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.programGradient}>
                    <View style={styles.programTop}>
                      <View style={{ flex: 1 }}>
                        <DiffBadge level={prog.difficulty} />
                        <Text style={styles.programName}>{prog.name}</Text>
                        <Text style={styles.programDesc}>{prog.description}</Text>
                      </View>
                      <View style={styles.playBtn}>
                        <Ionicons name="play" size={22} color="white" />
                      </View>
                    </View>

                    {/* Mini figures preview */}
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12, marginHorizontal: -4 }}>
                      {exercises.slice(0, 4).map((ex, i) => (
                        <View key={i} style={styles.miniExCard}>
                          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                            <StickFigure type={ex.animationType} color="rgba(255,255,255,0.9)" size={42} active />
                          </View>
                          <Text style={styles.miniExName} numberOfLines={1}>{ex.name}</Text>
                        </View>
                      ))}
                      {exercises.length > 4 && (
                        <View style={[styles.miniExCard, { justifyContent: 'center' }]}>
                          <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>+{exercises.length - 4}</Text>
                        </View>
                      )}
                    </ScrollView>

                    <View style={styles.programStats}>
                      <View style={styles.programStat}>
                        <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.8)" />
                        <Text style={styles.programStatText}>{prog.duration}</Text>
                      </View>
                      <View style={styles.programStat}>
                        <Ionicons name="flame-outline" size={14} color="rgba(255,255,255,0.8)" />
                        <Text style={styles.programStatText}>{prog.calories} cal</Text>
                      </View>
                      <View style={styles.programStat}>
                        <Ionicons name="barbell-outline" size={14} color="rgba(255,255,255,0.8)" />
                        <Text style={styles.programStatText}>{prog.exerciseIds.length} exercises</Text>
                      </View>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* ── Exercises Tab ── */}
        {activeTab === 'exercises' && (
          <View style={{ paddingBottom: Spacing.xl }}>
            {/* Category filter */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll} contentContainerStyle={{ paddingHorizontal: Spacing.xl, gap: Spacing.sm }}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catChip, category === cat.id && styles.catChipActive]}
                  onPress={() => setCategory(cat.id)}>
                  <Text style={[styles.catChipText, category === cat.id && styles.catChipTextActive]}>{cat.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Exercise grid */}
            <View style={styles.exerciseGrid}>
              {filteredExercises.map(ex => (
                <TouchableOpacity
                  key={ex.id}
                  style={styles.exerciseCard}
                  onPress={() => { setSelectedExercise(ex); setDetailVisible(true); }}
                  activeOpacity={0.85}>
                  {/* Animation area */}
                  <View style={[styles.exerciseCardAnim, { backgroundColor: ex.color + '15' }]}>
                    <StickFigure type={ex.animationType} color={ex.color} size={80} active />
                  </View>
                  <View style={styles.exerciseCardInfo}>
                    <Text style={styles.exerciseCardName} numberOfLines={1}>{ex.name}</Text>
                    <Text style={styles.exerciseCardMuscle} numberOfLines={1}>{ex.muscles.split(' · ')[0]}</Text>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                      <Text style={{ fontSize: 11, color: ex.color, fontWeight: '600' }}>{ex.sets}×{ex.reps === 1 ? '30s' : ex.reps}</Text>
                      <Text style={{ fontSize: 11, color: colors.textSecondary }}>{ex.calories} cal</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* ── History Tab ── */}
        {activeTab === 'history' && (
          <View style={{ padding: Spacing.xl }}>
            {/* Stats row */}
            <View style={styles.statsRow}>
              {[
                { icon: 'list-outline', val: workouts.length, label: 'Logged' },
                { icon: 'flame-outline', val: totalCal.toFixed(0), label: 'Calories' },
                { icon: 'time-outline', val: totalMins, label: 'Minutes' },
              ].map(s => (
                <View key={s.label} style={styles.statCard}>
                  <Ionicons name={s.icon as any} size={18} color={colors.primary} />
                  <Text style={styles.statVal}>{s.val}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </View>
              ))}
            </View>

            {loading ? (
              <View style={{ alignItems: 'center', paddingVertical: 48 }}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : workouts.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 64 }}>
                <Ionicons name="barbell-outline" size={48} color={colors.textSecondary} />
                <Text style={{ ...Typography.h3, color: colors.textPrimary, marginTop: 16 }}>No workouts yet</Text>
                <Text style={{ ...Typography.body, color: colors.textSecondary, marginTop: 8 }}>Start a program or log manually</Text>
              </View>
            ) : (
              workouts.map(w => {
                const matchEx = EXERCISES.find(e => e.name.toLowerCase() === w.exercise_name.toLowerCase());
                return (
                  <View key={w.id} style={styles.historyCard}>
                    <View style={[styles.historyIcon, { backgroundColor: (matchEx?.color ?? colors.primary) + '20' }]}>
                      {matchEx
                        ? <StickFigure type={matchEx.animationType} color={matchEx.color} size={38} active />
                        : <Ionicons name="barbell-outline" size={20} color={colors.primary} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.historyName}>{w.exercise_name}</Text>
                      <Text style={styles.historyDate}>{formatDate(w.created_at)}</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                        {w.sets != null && <View style={styles.miniChip}><Text style={styles.miniChipTxt}>{w.sets} sets</Text></View>}
                        {w.reps != null && <View style={styles.miniChip}><Text style={styles.miniChipTxt}>{w.reps} reps</Text></View>}
                        {w.duration_minutes != null && <View style={styles.miniChip}><Text style={styles.miniChipTxt}>{w.duration_minutes} min</Text></View>}
                        {w.calories_burned != null && <View style={styles.miniChip}><Text style={styles.miniChipTxt}>{w.calories_burned} cal</Text></View>}
                      </View>
                    </View>
                    <View style={{ gap: 6 }}>
                      <TouchableOpacity onPress={() => openEditModal(w)} style={styles.iconBtn}>
                        <Ionicons name="pencil-outline" size={16} color={colors.textSecondary} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDelete(w)} style={styles.iconBtn}>
                        <Ionicons name="trash-outline" size={16} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Exercise Detail Modal */}
      <ExerciseDetailModal
        exercise={selectedExercise}
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
        onLog={() => selectedExercise && openLogWithExercise(selectedExercise)}
        onStart={() => selectedExercise && startExercise(selectedExercise)}
      />

      {/* Active Workout Modal */}
      {activeWorkout && (
        <ActiveWorkoutModal
          visible={workoutVisible}
          state={activeWorkout}
          onSetDone={handleSetDone}
          onNext={activeWorkout.isResting ? handleRestDone : handleNextEx}
          onPrev={handlePrevEx}
          onClose={() => { setWorkoutVisible(false); setActiveWorkout(null); }}
        />
      )}

      {/* Log Workout Modal */}
      <Modal visible={logVisible} animationType="slide" transparent onRequestClose={() => setLogVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingId ? 'Edit Workout' : 'Log Workout'}</Text>
              <TouchableOpacity onPress={() => { setLogVisible(false); setForm(EMPTY_FORM); setEditingId(null); }}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.fieldLabel}>Exercise Name *</Text>
            <TextInput style={styles.input} value={form.exercise_name} onChangeText={v => setForm(f => ({ ...f, exercise_name: v }))} placeholder="e.g. Bench Press" placeholderTextColor={colors.textSecondary} />
            <View style={styles.fieldRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Sets</Text>
                <TextInput style={styles.input} value={form.sets} onChangeText={v => setForm(f => ({ ...f, sets: v }))} placeholder="3" keyboardType="numeric" placeholderTextColor={colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Reps</Text>
                <TextInput style={styles.input} value={form.reps} onChangeText={v => setForm(f => ({ ...f, reps: v }))} placeholder="12" keyboardType="numeric" placeholderTextColor={colors.textSecondary} />
              </View>
            </View>
            <View style={styles.fieldRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Duration (mins)</Text>
                <TextInput style={styles.input} value={form.duration_minutes} onChangeText={v => setForm(f => ({ ...f, duration_minutes: v }))} placeholder="30" keyboardType="numeric" placeholderTextColor={colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Calories</Text>
                <TextInput style={styles.input} value={form.calories_burned} onChangeText={v => setForm(f => ({ ...f, calories_burned: v }))} placeholder="200" keyboardType="numeric" placeholderTextColor={colors.textSecondary} />
              </View>
            </View>
            <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving}>
              {saving ? <ActivityIndicator color="white" size="small" /> : <Text style={styles.saveBtnText}>{editingId ? 'Save Changes' : 'Log Workout'}</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────
const makeStyles = (C: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.lg,
  },
  headerTitle: { ...Typography.h1, color: C.textPrimary },
  headerSubtitle: { ...Typography.body, color: C.textSecondary, marginTop: 2 },
  addBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center',
    ...Shadows.md,
  },

  tabs: {
    flexDirection: 'row', marginHorizontal: Spacing.xl, marginBottom: Spacing.lg,
    backgroundColor: C.backgroundSecondary, borderRadius: BorderRadius.md, padding: 4,
  },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: BorderRadius.sm - 2 },
  tabActive: { backgroundColor: C.background, ...Shadows.sm },
  tabText: { ...Typography.label, color: C.textSecondary },
  tabTextActive: { color: C.textPrimary, fontWeight: '700' },

  sectionTitle: { ...Typography.h3, color: C.textPrimary, marginBottom: 4 },
  sectionSub: { ...Typography.bodySmall, color: C.textSecondary, marginBottom: Spacing.lg },

  // Programs
  programCard: { borderRadius: 20, marginBottom: Spacing.lg, overflow: 'hidden', ...Shadows.md },
  programGradient: { padding: 20 },
  programTop: { flexDirection: 'row', alignItems: 'flex-start' },
  programName: { fontSize: 20, fontWeight: 'bold', color: 'white', marginTop: 8 },
  programDesc: { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 3 },
  playBtn: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center',
  },
  miniExCard: {
    alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12, padding: 8, marginRight: 8, minWidth: 64,
  },
  miniExName: { color: 'rgba(255,255,255,0.85)', fontSize: 10, marginTop: 4, textAlign: 'center' },
  programStats: { flexDirection: 'row', gap: 16, marginTop: 14 },
  programStat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  programStatText: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },

  // Exercise grid
  catScroll: { paddingVertical: Spacing.md },
  catChip: {
    paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20,
    backgroundColor: C.backgroundSecondary, borderWidth: 1, borderColor: C.border,
  },
  catChipActive: { backgroundColor: C.primary, borderColor: C.primary },
  catChipText: { fontSize: 13, fontWeight: '500', color: C.textSecondary },
  catChipTextActive: { color: 'white' },

  exerciseGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: Spacing.xl, gap: Spacing.md,
  },
  exerciseCard: {
    width: (SW - Spacing.xl * 2 - Spacing.md) / 2,
    backgroundColor: C.surface, borderRadius: 16,
    overflow: 'hidden', borderWidth: 1, borderColor: C.border, ...Shadows.sm,
  },
  exerciseCardAnim: {
    height: 110, alignItems: 'center', justifyContent: 'center',
  },
  exerciseCardInfo: { padding: 12 },
  exerciseCardName: { ...Typography.label, color: C.textPrimary, fontWeight: '700' },
  exerciseCardMuscle: { ...Typography.caption, color: C.textSecondary, marginTop: 2 },

  // Stats
  statsRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.xl },
  statCard: {
    flex: 1, backgroundColor: C.surface, borderRadius: BorderRadius.md,
    padding: Spacing.lg, alignItems: 'center', ...Shadows.sm,
    borderWidth: 1, borderColor: C.border,
  },
  statVal: { ...Typography.h3, color: C.textPrimary, fontWeight: 'bold', marginTop: 6 },
  statLabel: { ...Typography.caption, color: C.textSecondary, marginTop: 2 },

  // History card
  historyCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: C.surface, borderRadius: 16, padding: Spacing.lg,
    marginBottom: Spacing.md, ...Shadows.sm, borderWidth: 1, borderColor: C.border, gap: 12,
  },
  historyIcon: {
    width: 52, height: 52, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  historyName: { ...Typography.label, color: C.textPrimary, fontWeight: '700' },
  historyDate: { ...Typography.bodySmall, color: C.textSecondary, marginTop: 2 },
  miniChip: { backgroundColor: C.primaryLight, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  miniChipTxt: { color: C.primary, fontSize: 11, fontWeight: '600' },

  iconBtn: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: C.backgroundSecondary, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: C.border,
  },

  // Log modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: C.background, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: Spacing.xl, paddingBottom: Spacing.xl + 16,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xl },
  modalTitle: { ...Typography.h2, color: C.textPrimary },
  fieldLabel: { ...Typography.label, color: C.textSecondary, marginBottom: Spacing.xs, marginTop: Spacing.md },
  input: {
    backgroundColor: C.backgroundSecondary, borderRadius: BorderRadius.md,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    ...Typography.body, color: C.textPrimary,
  },
  fieldRow: { flexDirection: 'row', gap: Spacing.md },
  saveBtn: {
    backgroundColor: C.primary, borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg, alignItems: 'center', marginTop: Spacing.xl,
  },
  saveBtnText: { ...Typography.label, color: 'white', fontWeight: 'bold' },
});

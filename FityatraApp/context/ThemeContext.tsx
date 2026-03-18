import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Color palettes ──────────────────────────────────────────────────────────

const PRIMARY      = '#1DB954';
const PRIMARY_DARK = '#128C3A';

export interface ThemeColors {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  background: string;
  backgroundSecondary: string;
  pageBg: string;       // home screen page background
  surface: string;      // elevated card surface
  darkCard: string;     // feature card (home screen) — white in light, dark in dark
  textPrimary: string;
  textSecondary: string;
  textLight: string;
  border: string;
  shadow: string;
  error: string;
  success: string;
  warning: string;
  tabBarBg: string;
  tabBarBorder: string;
  isDark: boolean;
}

export const lightColors: ThemeColors = {
  primary:             PRIMARY,
  primaryDark:         PRIMARY_DARK,
  primaryLight:        '#F0FDF4',
  background:          '#FFFFFF',
  backgroundSecondary: '#F9FAFB',
  pageBg:              '#EFEFEF',
  surface:             '#FFFFFF',
  darkCard:            '#FFFFFF',
  textPrimary:         '#1C1C1E',
  textSecondary:       '#6B7280',
  textLight:           '#9CA3AF',
  border:              '#E5E7EB',
  shadow:              'rgba(0,0,0,0.08)',
  error:               '#EF4444',
  success:             PRIMARY,
  warning:             '#F59E0B',
  tabBarBg:            '#FFFFFF',
  tabBarBorder:        '#E5E7EB',
  isDark:              false,
};

export const darkColors: ThemeColors = {
  primary:             PRIMARY,
  primaryDark:         PRIMARY_DARK,
  primaryLight:        'rgba(29,185,84,0.15)',
  background:          '#111111',
  backgroundSecondary: '#1C1C1E',
  pageBg:              '#000000',
  surface:             '#1C1C1E',
  darkCard:            '#2C2C2E',
  textPrimary:         '#F5F5F5',
  textSecondary:       '#ABABAB',
  textLight:           '#666666',
  border:              '#2C2C2E',
  shadow:              'rgba(0,0,0,0.4)',
  error:               '#FF6B6B',
  success:             PRIMARY,
  warning:             '#FBBF24',
  tabBarBg:            '#111111',
  tabBarBorder:        '#2C2C2E',
  isDark:              true,
};

// ─── Context ─────────────────────────────────────────────────────────────────

interface AppContextValue {
  colors: ThemeColors;
  isDark: boolean;
  toggleTheme: () => void;
  profileImage: string | null;
  setProfileImage: (uri: string | null) => Promise<void>;
}

const AppContext = createContext<AppContextValue>({
  colors: lightColors,
  isDark: false,
  toggleTheme: () => {},
  profileImage: null,
  setProfileImage: async () => {},
});

export function AppProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(false);
  const [profileImage, setProfileImageState] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem('appTheme'),
      AsyncStorage.getItem('profileImage'),
    ]).then(([theme, img]) => {
      if (theme === 'dark') setIsDark(true);
      if (img) setProfileImageState(img);
    });
  }, []);

  const toggleTheme = async () => {
    const next = !isDark;
    setIsDark(next);
    await AsyncStorage.setItem('appTheme', next ? 'dark' : 'light');
  };

  const setProfileImage = async (uri: string | null) => {
    setProfileImageState(uri);
    if (uri) await AsyncStorage.setItem('profileImage', uri);
    else await AsyncStorage.removeItem('profileImage');
  };

  return (
    <AppContext.Provider value={{
      colors: isDark ? darkColors : lightColors,
      isDark,
      toggleTheme,
      profileImage,
      setProfileImage,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useTheme = () => useContext(AppContext);

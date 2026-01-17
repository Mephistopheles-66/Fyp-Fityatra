import React from 'react';
import { Slot } from 'expo-router';
import { StatusBar, LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useTheme } from '../context/ThemeContext';

LogBox.ignoreLogs(['Warning: props.pointerEvents is deprecated']);

function InnerLayout() {
  const { isDark, colors } = useTheme();
  return (
    <>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      <Slot />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <InnerLayout />
      </AppProvider>
    </SafeAreaProvider>
  );
}

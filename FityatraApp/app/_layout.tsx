import React from 'react';
import { Slot } from 'expo-router';
import { SafeAreaView, StyleSheet, StatusBar } from 'react-native';
import { Colors } from '@/constants/theme';

// Suppress deprecated pointerEvents warning
console.ignoredYellowBox = ['Warning: props.pointerEvents is deprecated'];
import { LogBox } from 'react-native';
LogBox.ignoreLogs(['Warning: props.pointerEvents is deprecated']);

export default function RootLayout() {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <Slot />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});

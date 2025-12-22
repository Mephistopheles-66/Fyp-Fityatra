import { LogBox } from 'react-native';

// Suppress the deprecated pointerEvents warning
LogBox.ignoreLogs([
  'Warning: props.pointerEvents is deprecated. Use style.pointerEvents',
  'props.pointerEvents is deprecated'
]);

// Import the Expo Router entry point
import 'expo-router/entry';
/**
 * Returns a color from the current theme, with optional per-component overrides.
 * Falls back to useTheme() from ThemeContext.
 */

import { useTheme } from '@/context/ThemeContext';

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: string
) {
  const { isDark, colors } = useTheme();
  const theme = isDark ? 'dark' : 'light';
  const colorFromProps = props[theme];

  if (colorFromProps) {
    return colorFromProps;
  }

  const key = colorName as keyof typeof colors;
  const value = colors[key];
  return typeof value === 'string' ? value : colors.textPrimary;
}

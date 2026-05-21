import React from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';
import { Colors, BorderRadius, Spacing, Shadows } from '../styles/theme';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  variant?: 'light' | 'dark';
}

export function Card({ children, style, variant = 'light', ...props }: CardProps) {
  const isDark = variant === 'dark';
  return (
    <View
      style={[
        styles.card,
        isDark ? styles.darkCard : styles.lightCard,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    ...Shadows.clean,
  },
  lightCard: {
    backgroundColor: Colors.background.card,
    borderWidth: 1,
    borderColor: Colors.border.light,
  },
  darkCard: {
    backgroundColor: Colors.background.darkCard,
  },
});
export default Card;

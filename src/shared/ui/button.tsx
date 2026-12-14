import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { colors, gradients, radii, spacing } from '@/shared/theme';

import { AppText } from './text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'glass';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

const heightBySize: Record<ButtonSize, number> = {
  // Mínimo táctil recomendado: 44 × 44 px.
  sm: 44,
  md: 52,
  lg: 58,
};

const paddingBySize: Record<ButtonSize, number> = {
  sm: 14,
  md: 18,
  lg: 22,
};

const textColorByVariant: Record<ButtonVariant, string> = {
  primary: colors.onPrimary,
  secondary: colors.text,
  ghost: colors.textSecondary,
  danger: colors.danger,
  glass: colors.white,
};

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  fullWidth = false,
  disabled,
  style,
  onPressIn,
  onPressOut,
  accessibilityLabel,
  ...props
}: ButtonProps) {
  const scale = useSharedValue(1);
  const isDisabled = Boolean(disabled || loading);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = (event: GestureResponderEvent) => {
    scale.set(withSpring(0.97, { damping: 18, stiffness: 240 }));
    onPressIn?.(event);
  };

  const handlePressOut = (event: GestureResponderEvent) => {
    scale.set(withSpring(1, { damping: 18, stiffness: 240 }));
    onPressOut?.(event);
  };

  const isIconOnly = !label;
  const sizeStyle = {
    minHeight: heightBySize[size],
    paddingHorizontal: isIconOnly ? 0 : paddingBySize[size],
    width: isIconOnly ? heightBySize[size] : undefined,
  } as const;

  return (
    <Animated.View
      style={[fullWidth && styles.fullWidth, animatedStyle, isDisabled && styles.disabled]}
    >
      <Pressable
        {...props}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled }}
        disabled={isDisabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[styles.base, sizeStyle, styles[variant], style]}
      >
        {variant === 'primary' ? (
          <LinearGradient
            colors={gradients.primary}
            end={{ x: 1, y: 1 }}
            start={{ x: 0, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}

        {loading ? (
          <ActivityIndicator color={textColorByVariant[variant]} size="small" />
        ) : (
          icon
        )}

        {label ? (
          <AppText
            color={textColorByVariant[variant]}
            style={styles.label}
            variant="bodyStrong"
          >
            {label}
          </AppText>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'transparent',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    overflow: 'hidden',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  disabled: {
    opacity: 0.55,
  },
  label: {
    letterSpacing: 0.1,
  },
  primary: {
    backgroundColor: colors.primaryStrong,
  },
  secondary: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
  },
  glass: {
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
  },
});

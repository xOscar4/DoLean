import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { getInitials } from '@/shared/lib';
import { colors, gradients, radii } from '@/shared/theme';

import { AppText } from './text';

interface AvatarProps {
  value?: string | null;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function Avatar({ value, size = 44, style }: AvatarProps) {
  const initials = getInitials(value);

  return (
    <LinearGradient
      colors={gradients.avatar}
      end={{ x: 1, y: 1 }}
      start={{ x: 0, y: 0 }}
      style={[
        styles.base,
        { borderRadius: size / 2, height: size, width: size },
        style,
      ]}
    >
      <AppText
        color={colors.white}
        style={{ fontSize: Math.max(12, size * 0.32), fontWeight: '700' }}
      >
        {initials}
      </AppText>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 1,
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radii.pill,
  },
});

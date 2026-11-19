import { Text, type TextProps } from 'react-native';

import { colors, typography } from '@/shared/theme';

export type AppTextVariant = keyof typeof typography;

interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

export function AppText({
  variant = 'body',
  color,
  align,
  style,
  ...props
}: AppTextProps) {
  return (
    <Text
      {...props}
      style={[
        typography[variant],
        { color: color ?? colors.text },
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}

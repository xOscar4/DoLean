import { Eye, EyeOff, CircleAlert } from 'lucide-react-native';
import { forwardRef, useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { colors, radii, spacing } from '@/shared/theme';

import { AppText } from './text';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}

export const Input = forwardRef<TextInput, InputProps>(function Input(
  {
    label,
    error,
    hint,
    leftIcon,
    containerStyle,
    inputStyle,
    secureTextEntry,
    multiline,
    onFocus,
    onBlur,
    style,
    ...props
  },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const canTogglePassword = Boolean(secureTextEntry);
  const isSecure = canTogglePassword ? !passwordVisible : false;

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText style={styles.label} variant="label">
          {label}
        </AppText>
      ) : null}

      <View
        style={[
          styles.field,
          multiline && styles.fieldMultiline,
          focused && styles.fieldFocused,
          error ? styles.fieldError : null,
        ]}
      >
        {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}

        <TextInput
          {...props}
          ref={ref}
          multiline={multiline}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          placeholderTextColor={colors.textFaint}
          secureTextEntry={isSecure}
          selectionColor={colors.primary}
          style={[
            styles.input,
            leftIcon ? styles.inputWithIcon : null,
            canTogglePassword ? styles.inputWithToggle : null,
            multiline ? styles.inputMultiline : null,
            inputStyle,
            style,
          ]}
          textAlignVertical={multiline ? 'top' : 'center'}
        />

        {canTogglePassword ? (
          <Pressable
            accessibilityLabel={passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => setPasswordVisible((current) => !current)}
            style={styles.toggle}
          >
            {passwordVisible ? (
              <EyeOff color={colors.textMuted} size={19} />
            ) : (
              <Eye color={colors.textMuted} size={19} />
            )}
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <View style={styles.messageRow}>
          <CircleAlert color={colors.danger} size={14} />
          <AppText color={colors.danger} style={styles.message} variant="caption">
            {error}
          </AppText>
        </View>
      ) : hint ? (
        <AppText color={colors.textFaint} style={styles.hint} variant="caption">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  label: {
    color: colors.textSecondary,
    marginBottom: 8,
  },
  field: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 54,
    paddingHorizontal: 14,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    minHeight: 120,
    paddingVertical: 4,
  },
  fieldFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  fieldError: {
    borderColor: colors.danger,
  },
  leftIcon: {
    marginRight: 10,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontSize: 15,
    paddingVertical: 14,
  },
  inputWithIcon: {
    paddingLeft: 0,
  },
  inputWithToggle: {
    paddingRight: 34,
  },
  inputMultiline: {
    minHeight: 110,
    paddingTop: 14,
  },
  toggle: {
    alignItems: 'center',
    height: 34,
    justifyContent: 'center',
    position: 'absolute',
    right: 8,
    width: 34,
  },
  messageRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 7,
  },
  message: {
    flex: 1,
  },
  hint: {
    marginTop: 7,
  },
});

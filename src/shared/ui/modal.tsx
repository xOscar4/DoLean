import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Animated, { FadeInUp, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radii, shadows, spacing } from '@/shared/theme';

import { Button } from './button';
import { InlineAlert } from './states';
import { AppText } from './text';

interface SheetModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function SheetModal({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: SheetModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      // Android edge-to-edge: sin ambas, el modal no cubre la zona de la barra de navegación.
      navigationBarTranslucent
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel="Cerrar"
          accessibilityRole="button"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          pointerEvents="box-none"
          style={styles.sheetWrap}
        >
          <Animated.View
            entering={SlideInDown.springify().damping(19).stiffness(170)}
            style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) }]}
          >
            <View style={styles.handle} />

            <View style={styles.header}>
              <View style={styles.headerText}>
                <AppText variant="subtitle">{title}</AppText>
                {subtitle ? (
                  <AppText color={colors.textMuted} style={styles.subtitle} variant="caption">
                    {subtitle}
                  </AppText>
                ) : null}
              </View>

              <Pressable
                accessibilityLabel="Cerrar"
                accessibilityRole="button"
                hitSlop={10}
                onPress={onClose}
                style={styles.closeButton}
              >
                <X color={colors.textSecondary} size={20} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.body}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>

            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  destructive?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  loading = false,
  destructive = false,
  error,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={onCancel}
      // Android edge-to-edge: sin ambas, el modal no cubre la zona de la barra de navegación.
      navigationBarTranslucent
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={styles.dialogOverlay}>
        <Pressable
          accessibilityLabel="Cerrar"
          accessibilityRole="button"
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />

        <Animated.View entering={FadeInUp.duration(220)} style={styles.dialog}>
          <AppText variant="subtitle">{title}</AppText>
          <AppText color={colors.textMuted} style={styles.dialogMessage} variant="body">
            {message}
          </AppText>

          {error ? <InlineAlert message={error} /> : null}

          <View style={styles.dialogActions}>
            <Button
              disabled={loading}
              fullWidth
              label={cancelLabel}
              onPress={onCancel}
              size="sm"
              variant="secondary"
            />
            <Button
              fullWidth
              label={confirmLabel}
              loading={loading}
              onPress={onConfirm}
              size="sm"
              variant={destructive ? 'danger' : 'primary'}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    // En horizontal o en tablet, la hoja no se estira a todo el ancho.
    alignSelf: 'center',
    maxWidth: 560,
    width: '100%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    borderColor: colors.border,
    borderWidth: 1,
    maxHeight: '90%',
    paddingTop: 10,
    ...shadows.card,
  },
  handle: {
    alignSelf: 'center',
    backgroundColor: colors.borderStrong,
    borderRadius: 2,
    height: 4,
    marginBottom: 14,
    width: 42,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: 22,
  },
  headerText: {
    flex: 1,
    gap: spacing.xs,
  },
  subtitle: {
    marginTop: 1,
  },
  closeButton: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  body: {
    paddingBottom: 18,
    paddingHorizontal: 22,
    paddingTop: 18,
  },
  footer: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 14,
  },
  dialogOverlay: {
    alignItems: 'center',
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  dialog: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.md,
    maxWidth: 400,
    padding: 22,
    width: '100%',
    ...shadows.card,
  },
  dialogMessage: {
    marginBottom: 4,
  },
  dialogActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: 6,
  },
});

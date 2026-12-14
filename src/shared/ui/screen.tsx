import { LinearGradient } from 'expo-linear-gradient';
import type { ReactElement, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type RefreshControlProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, gradients, layout } from '@/shared/theme';

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  edges?: Edge[];
  contentContainerStyle?: StyleProp<ViewStyle>;
  refreshControl?: ReactElement<RefreshControlProps>;
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
  /** Permite bloquear el scroll vertical mientras un gesto interno (p. ej. arrastrar una nota) está activo. */
  scrollEnabled?: boolean;
}

export function Screen({
  children,
  scroll = false,
  padded = false,
  edges = ['top', 'left', 'right'],
  contentContainerStyle,
  refreshControl,
  keyboardShouldPersistTaps = 'handled',
  scrollEnabled = true,
}: ScreenProps) {
  const content = (
    <View
      style={[
        styles.inner,
        scroll ? styles.scrollInner : styles.flex,
        padded && styles.padded,
        contentContainerStyle,
      ]}
    >
      {children}
    </View>
  );

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.app} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={styles.orbPrimary} />
      <View pointerEvents="none" style={styles.orbAccent} />
      <View pointerEvents="none" style={styles.orbBottom} />

      <SafeAreaView edges={edges} style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          {scroll ? (
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps={keyboardShouldPersistTaps}
              refreshControl={refreshControl}
              scrollEnabled={scrollEnabled}
              showsVerticalScrollIndicator={false}
              style={styles.flex}
            >
              {content}
            </ScrollView>
          ) : (
            content
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: colors.background,
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  inner: {
    alignSelf: 'center',
    maxWidth: layout.maxContentWidth,
    width: '100%',
  },
  scrollInner: {
    flexGrow: 1,
  },
  padded: {
    paddingHorizontal: layout.screenPadding,
  },
  orbPrimary: {
    backgroundColor: colors.primaryGlow,
    borderRadius: 180,
    height: 360,
    position: 'absolute',
    right: -150,
    top: -150,
    width: 360,
  },
  orbAccent: {
    backgroundColor: colors.infoGlow,
    borderRadius: 130,
    height: 260,
    left: -150,
    position: 'absolute',
    top: 220,
    width: 260,
  },
  orbBottom: {
    backgroundColor: colors.primaryGlow,
    borderRadius: 190,
    bottom: -220,
    height: 380,
    left: -90,
    position: 'absolute',
    width: 380,
  },
});

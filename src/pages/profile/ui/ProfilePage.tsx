import { LinearGradient } from 'expo-linear-gradient';
import {
  CalendarDays,
  ChevronRight,
  KeyRound,
  MonitorSmartphone,
  ShieldCheck,
  UserPen,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { useProfileQuery } from '@/entities/user';
import { LogoutAllButton, LogoutButton } from '@/features/auth/logout';
import { ChangePasswordForm } from '@/features/profile/change-password';
import { EditProfileForm } from '@/features/profile/edit-profile';
import { getErrorMessage } from '@/shared/api';
import { capitalize, formatDate } from '@/shared/lib';
import { colors, gradients, radii, spacing } from '@/shared/theme';
import {
  AppText,
  Avatar,
  Card,
  ErrorState,
  LoadingState,
  Screen,
  SectionHeader,
  SheetModal,
} from '@/shared/ui';
import { PageHeader } from '@/widgets/app-header';

import { StorageCard } from './StorageCard';

type ProfileSheet = 'edit' | 'password' | 'sessions';

interface MetaChipProps {
  icon: LucideIcon;
  label: string;
}

function MetaChip({ icon: Icon, label }: MetaChipProps) {
  return (
    <View style={styles.metaChip}>
      <Icon color={colors.textSecondary} size={13} />
      <AppText color={colors.textSecondary} variant="caption">
        {label}
      </AppText>
    </View>
  );
}

interface SettingsRowProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onPress: () => void;
  last?: boolean;
}

/** Fila tipo ajustes: abre el formulario correspondiente en una ventana. */
function SettingsRow({ icon: Icon, title, subtitle, onPress, last = false }: SettingsRowProps) {
  return (
    <Pressable
      accessibilityHint={subtitle}
      accessibilityLabel={title}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingsRow,
        !last && styles.settingsDivider,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.settingsIcon}>
        <Icon color={colors.primary} size={18} />
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText color={colors.textMuted} numberOfLines={1} variant="caption">
          {subtitle}
        </AppText>
      </View>
      <ChevronRight color={colors.textFaint} size={18} />
    </Pressable>
  );
}

export function ProfilePage() {
  const profileQuery = useProfileQuery();
  const profile = profileQuery.data;
  const [sheet, setSheet] = useState<ProfileSheet | null>(null);

  if (!profile) {
    return (
      <Screen contentContainerStyle={styles.screen} padded>
        <PageHeader right={<LogoutButton />} title="Perfil" />
        {profileQuery.isError ? (
          <ErrorState
            message={getErrorMessage(profileQuery.error)}
            onRetry={() => {
              void profileQuery.refetch();
            }}
          />
        ) : (
          <LoadingState message="Cargando tu perfil..." />
        )}
      </Screen>
    );
  }

  return (
    <Screen
      contentContainerStyle={styles.screen}
      padded
      refreshControl={
        <RefreshControl
          colors={[colors.primary]}
          onRefresh={() => {
            void profileQuery.refetch();
          }}
          progressBackgroundColor={colors.surface}
          refreshing={profileQuery.isRefetching}
          tintColor={colors.primary}
        />
      }
      scroll
    >
      <PageHeader right={<LogoutButton />} subtitle="Tu cuenta en DoLean" title="Perfil" />

      {/* Identidad: avatar, nombre, correo, biografía y datos de la cuenta. */}
      <LinearGradient
        colors={gradients.heroSoft}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={styles.summary}
      >
        <View style={styles.identity}>
          <Avatar size={64} value={profile.displayName ?? profile.email} />
          <View style={styles.flex}>
            <AppText numberOfLines={2} variant="title">
              {profile.displayName ?? 'Sin nombre visible'}
            </AppText>
            <AppText color={colors.textMuted} numberOfLines={1} variant="caption">
              {profile.email}
            </AppText>
          </View>
        </View>

        <AppText color={profile.bio ? colors.textSecondary : colors.textFaint} variant="body">
          {profile.bio ?? 'Aún no has escrito una biografía.'}
        </AppText>

        <View style={styles.metaRow}>
          <MetaChip icon={ShieldCheck} label={capitalize(profile.role)} />
          <MetaChip icon={CalendarDays} label={`Desde ${formatDate(profile.createdAt)}`} />
        </View>
      </LinearGradient>

      <StorageCard />

      <View style={styles.section}>
        <SectionHeader title="Cuenta" />
        <Card padded={false} style={styles.settingsCard}>
          <SettingsRow
            icon={UserPen}
            onPress={() => setSheet('edit')}
            subtitle="Nombre visible y biografía"
            title="Editar perfil"
          />
          <SettingsRow
            icon={KeyRound}
            onPress={() => setSheet('password')}
            subtitle="Se cerrarán tus sesiones al cambiarla"
            title="Cambiar contraseña"
          />
          <SettingsRow
            icon={MonitorSmartphone}
            last
            onPress={() => setSheet('sessions')}
            subtitle="Si perdiste un teléfono o usaste un equipo ajeno"
            title="Cerrar sesión en todos los dispositivos"
          />
        </Card>
      </View>

      <SheetModal
        onClose={() => setSheet(null)}
        subtitle="Nombre visible y biografía."
        title="Editar perfil"
        visible={sheet === 'edit'}
      >
        {sheet === 'edit' ? <EditProfileForm profile={profile} /> : null}
      </SheetModal>

      <SheetModal
        onClose={() => setSheet(null)}
        subtitle="Al cambiarla se cerrarán tus sesiones y deberás iniciar sesión de nuevo."
        title="Cambiar contraseña"
        visible={sheet === 'password'}
      >
        {sheet === 'password' ? <ChangePasswordForm /> : null}
      </SheetModal>

      <SheetModal
        onClose={() => setSheet(null)}
        subtitle="Cierra la sesión en todos los teléfonos y equipos donde hayas entrado, incluido este."
        title="Sesiones"
        visible={sheet === 'sessions'}
      >
        {sheet === 'sessions' ? <LogoutAllButton /> : null}
      </SheetModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.xl,
    paddingBottom: 32,
    paddingTop: 10,
  },
  summary: {
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.lg,
    overflow: 'hidden',
    padding: 18,
  },
  identity: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.lg,
  },
  flex: {
    flex: 1,
    gap: spacing.xxs,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metaChip: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  section: {
    gap: spacing.md,
  },
  settingsCard: {
    padding: 0,
  },
  settingsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  settingsDivider: {
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  settingsIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.sm,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  pressed: {
    backgroundColor: colors.glass,
  },
});

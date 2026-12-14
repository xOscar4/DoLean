import { CalendarDays, Mail, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { useProfileQuery } from '@/entities/user';
import { LogoutAllButton, LogoutButton } from '@/features/auth/logout';
import { ChangePasswordForm } from '@/features/profile/change-password';
import { EditProfileForm } from '@/features/profile/edit-profile';
import { getErrorMessage } from '@/shared/api';
import { capitalize, formatDate } from '@/shared/lib';
import { colors } from '@/shared/theme';
import {
  AppText,
  Avatar,
  Card,
  ErrorState,
  LoadingState,
  Screen,
  SectionHeader,
} from '@/shared/ui';
import { PageHeader } from '@/widgets/app-header';

import { StorageCard } from './StorageCard';

interface InfoRowProps {
  icon: LucideIcon;
  label: string;
  value: string;
}

function InfoRow({ icon: Icon, label, value }: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      <Icon color={colors.textMuted} size={18} />
      <View style={styles.infoText}>
        <AppText color={colors.textMuted} variant="caption">
          {label}
        </AppText>
        <AppText numberOfLines={2} variant="bodyStrong">
          {value}
        </AppText>
      </View>
    </View>
  );
}

export function ProfilePage() {
  const profileQuery = useProfileQuery();
  const profile = profileQuery.data;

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

      <Card style={styles.summary}>
        <View style={styles.identity}>
          <Avatar size={56} value={profile.displayName ?? profile.email} />
          <View style={styles.identityText}>
            <AppText numberOfLines={2} variant="subtitle">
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

        <View style={styles.infoList}>
          <InfoRow icon={Mail} label="Correo electrónico" value={profile.email} />
          <InfoRow icon={ShieldCheck} label="Rol" value={capitalize(profile.role)} />
          <InfoRow icon={CalendarDays} label="Miembro desde" value={formatDate(profile.createdAt)} />
        </View>
      </Card>

      <StorageCard />

      <View style={styles.section}>
        <SectionHeader subtitle="Nombre visible y biografía." title="Editar perfil" />
        <Card>
          <EditProfileForm profile={profile} />
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader
          subtitle="Al cambiarla se cerrarán tus sesiones y deberás iniciar sesión de nuevo."
          title="Cambiar contraseña"
        />
        <Card>
          <ChangePasswordForm />
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader
          subtitle="Si perdiste un teléfono o entraste desde un equipo ajeno."
          title="Sesiones"
        />
        <Card>
          <LogoutAllButton />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: 20,
    paddingBottom: 32,
    paddingTop: 10,
  },
  summary: {
    gap: 16,
  },
  identity: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  infoList: {
    gap: 14,
  },
  infoRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  infoText: {
    flex: 1,
    gap: 2,
  },
  section: {
    gap: 12,
  },
});

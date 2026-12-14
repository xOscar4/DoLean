import { router } from 'expo-router';
import { FolderOpen } from 'lucide-react-native';
import { RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { useProgressQuery } from '@/entities/progress';
import { useLastProjectId, useProjectsQuery, type Project } from '@/entities/project';
import { useAuth, UserAvatar } from '@/entities/user';
import { LogoutButton } from '@/features/auth/logout';
import { CreateProjectAction } from '@/features/project/create-project';
import { getErrorMessage } from '@/shared/api';
import { capitalize } from '@/shared/lib';
import { colors, radii, spacing } from '@/shared/theme';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  SkeletonList,
  Screen,
  SectionHeader,
} from '@/shared/ui';
import { QuickRecordCard } from '@/widgets/quick-record';

import { DailyTipCard } from './components/DailyTipCard';
import { LastRecordingCard } from './components/LastRecordingCard';
import { RecentProjectsCarousel } from './components/RecentProjectsCarousel';
import { TuningScoreCard } from './components/TuningScoreCard';

function getGreeting(): string {
  const hour = new Date().getHours();

  if (hour < 12) {
    return 'Buenos días';
  }

  if (hour < 19) {
    return 'Buenas tardes';
  }

  return 'Buenas noches';
}

function getDisplayName(email: string): string {
  if (!email) {
    return 'creador';
  }

  const base = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
  return capitalize(base || 'creador');
}

function openProject(project: Project) {
  router.push({ pathname: '/projects/[id]', params: { id: project.id } });
}

export function DashboardPage() {
  const { user } = useAuth();
  const projectsQuery = useProjectsQuery();
  const projects = projectsQuery.data ?? [];
  const lastProjectId = useLastProjectId(user?.email ?? null);
  // El proyecto tiene que seguir estando en la lista accesible del usuario.
  const lastProject = lastProjectId
    ? (projects.find((project) => project.id === lastProjectId) ?? null)
    : null;
  const recentProjects = projects.slice(0, 6);
  // Progreso real de afinación (GET /users/me/progress): puntuación y último análisis.
  const progressQuery = useProgressQuery();
  const progressItems = progressQuery.data?.items ?? [];
  // Los items vienen de la más antigua a la más reciente.
  const latestRecording = progressItems.length > 0 ? progressItems[progressItems.length - 1] : null;
  const displayName = getDisplayName(user?.email ?? '');

  return (
    <Screen
      contentContainerStyle={styles.screen}
      padded
      refreshControl={
        <RefreshControl
          colors={[colors.primary]}
          onRefresh={() => {
            void projectsQuery.refetch();
            void progressQuery.refetch();
          }}
          progressBackgroundColor={colors.surface}
          refreshing={projectsQuery.isRefetching || progressQuery.isRefetching}
          tintColor={colors.primary}
        />
      }
      scroll
    >
      {/* Cabecera compacta: avatar, saludo y nombre; el protagonismo es del titular. */}
      <Animated.View entering={FadeInUp.duration(420)} style={styles.header}>
        <UserAvatar size={44} user={user} />
        <View style={styles.headerText}>
          <AppText color={colors.textMuted} variant="caption">
            {getGreeting()}
          </AppText>
          <AppText numberOfLines={1} variant="bodyStrong">
            {displayName}
          </AppText>
        </View>
        <LogoutButton />
      </Animated.View>

      {/* Titular en dos tonos: la segunda línea en gris tenue. */}
      <Animated.View entering={FadeInUp.delay(40).duration(440)} style={styles.headline}>
        <AppText variant="display">Tu voz, afinada.</AppText>
        <AppText color={colors.textFaint} variant="display">
          Cada nota cuenta.
        </AppText>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(80).duration(460)}>
        <QuickRecordCard />
      </Animated.View>

      {latestRecording ? (
        <Animated.View entering={FadeInUp.delay(110).duration(460)}>
          <LastRecordingCard item={latestRecording} />
        </Animated.View>
      ) : lastProject ? (
        <Animated.View entering={FadeInUp.delay(110).duration(460)}>
          <Card style={styles.continueCard} variant="soft">
            <View style={styles.continueRow}>
              <View style={styles.continueIcon}>
                <FolderOpen color={colors.primary} size={18} />
              </View>
              <View style={styles.continueText}>
                <AppText variant="bodyStrong">Continúa donde lo dejaste</AppText>
                <AppText color={colors.textMuted} numberOfLines={1} variant="caption">
                  {lastProject.name}
                </AppText>
              </View>
              <Button
                label="Abrir"
                onPress={() => openProject(lastProject)}
                size="sm"
                variant="secondary"
              />
            </View>
          </Card>
        </Animated.View>
      ) : null}

      <Animated.View entering={FadeInUp.delay(140).duration(460)}>
        <TuningScoreCard
          error={progressQuery.isError ? getErrorMessage(progressQuery.error) : null}
          isLoading={progressQuery.isPending}
          onRetry={() => {
            void progressQuery.refetch();
          }}
          summary={progressQuery.data?.summary ?? null}
        />
      </Animated.View>

      <View style={styles.section}>
        <SectionHeader subtitle="Desliza para ver más" title="Proyectos recientes" />

        {projectsQuery.isPending ? (
          <SkeletonList count={2} label="Cargando tus proyectos" />
        ) : projectsQuery.isError ? (
          <ErrorState
            compact
            message={getErrorMessage(projectsQuery.error)}
            onRetry={() => {
              void projectsQuery.refetch();
            }}
          />
        ) : recentProjects.length === 0 ? (
          <EmptyState
            action={
              <CreateProjectAction label="Crear proyecto" onCreated={openProject} size="sm" />
            }
            compact
            description="Graba tu voz arriba o crea tu primer proyecto para empezar."
            icon={FolderOpen}
            title="Tu primer proyecto te espera"
          />
        ) : (
          <RecentProjectsCarousel projects={recentProjects} />
        )}
      </View>

      <Animated.View entering={FadeInUp.delay(200).duration(460)}>
        <DailyTipCard />
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.xxl,
    paddingBottom: 28,
    paddingTop: 10,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
  },
  headline: {
    marginTop: -spacing.xs,
  },
  continueCard: {
    padding: 14,
  },
  continueRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  continueIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  continueText: {
    flex: 1,
    gap: spacing.xxs,
  },
  section: {
    gap: spacing.lg,
  },
});

import { Link, router } from 'expo-router';
import { AudioLines, FolderOpen, Sparkles } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import {
  ProjectCard,
  useLastProjectId,
  useProjectsQuery,
  type Project,
} from '@/entities/project';
import { useAuth, UserAvatar } from '@/entities/user';
import { LogoutButton } from '@/features/auth/logout';
import { CreateProjectAction } from '@/features/project/create-project';
import { getErrorMessage } from '@/shared/api';
import { capitalize, pluralize } from '@/shared/lib';
import { colors, gradients, radii } from '@/shared/theme';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SectionHeader,
  Waveform,
} from '@/shared/ui';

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

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  tone?: 'primary' | 'accent';
}

function StatCard({ icon: Icon, label, value, tone = 'primary' }: StatCardProps) {
  const accent = tone === 'accent';

  return (
    <Card style={styles.statCard} variant="soft">
      <View
        style={[
          styles.statIcon,
          { backgroundColor: accent ? colors.accentSoft : colors.primarySoft },
        ]}
      >
        <Icon color={accent ? colors.accent : colors.primary} size={17} />
      </View>
      <View style={styles.statText}>
        <AppText variant="title">{value}</AppText>
        <AppText color={colors.textMuted} variant="caption">
          {label}
        </AppText>
      </View>
    </Card>
  );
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
  const recentProjects = projects.slice(0, 3);
  const [weekAgo] = useState(() => Date.now() - 7 * 24 * 60 * 60 * 1_000);
  const recentCount = projects.filter(
    (project) => new Date(project.createdAt).getTime() >= weekAgo,
  ).length;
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
          }}
          progressBackgroundColor={colors.surface}
          refreshing={projectsQuery.isRefetching}
          tintColor={colors.primary}
        />
      }
      scroll
    >
      <Animated.View entering={FadeInUp.duration(420)} style={styles.header}>
        <View style={styles.headerText}>
          <AppText color={colors.primary} variant="overline">
            TU ESTUDIO
          </AppText>
          <AppText numberOfLines={2} variant="title">
            {getGreeting()}, {displayName}
          </AppText>
          <AppText color={colors.textMuted} numberOfLines={1} variant="caption">
            {user?.email || 'Sesión activa'}
          </AppText>
        </View>

        <View style={styles.headerActions}>
          <UserAvatar size={46} user={user} />
          <LogoutButton />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(80).duration(460)}>
        <LinearGradient
          colors={gradients.hero}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={styles.hero}
        >
          <View style={styles.heroOrb} />

          <View style={styles.heroLabel}>
            <AudioLines color={colors.primary} size={16} />
            <AppText color={colors.textSecondary} variant="overline">
              ESPACIO CREATIVO
            </AppText>
          </View>

          <AppText style={styles.heroTitle} variant="title">
            Tus ideas suenan mejor organizadas.
          </AppText>

          <AppText color={colors.textSecondary} variant="body">
            Crea un proyecto para agrupar grabaciones, notas y análisis en un solo lugar.
          </AppText>

          <Waveform
            animated
            bars={26}
            color={colors.primary}
            height={42}
            style={styles.heroWave}
          />

          <CreateProjectAction
            fullWidth
            label="Crear proyecto"
            onCreated={openProject}
            variant="glass"
          />
        </LinearGradient>
      </Animated.View>

      {lastProject ? (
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

      <Animated.View entering={FadeInUp.delay(140).duration(460)} style={styles.statsRow}>
        <StatCard
          icon={FolderOpen}
          label={pluralize(projects.length, 'proyecto', 'proyectos')}
          value={String(projects.length)}
        />
        <StatCard
          icon={Sparkles}
          label="nuevos esta semana"
          tone="accent"
          value={String(recentCount)}
        />
      </Animated.View>

      <View style={styles.section}>
        <SectionHeader
          action={
            <Link asChild href="/projects">
              <Pressable accessibilityRole="link" hitSlop={8}>
                <AppText color={colors.primary} variant="label">
                  Ver todos
                </AppText>
              </Pressable>
            </Link>
          }
          subtitle="Tus espacios de trabajo más recientes"
          title="Proyectos recientes"
        />

        {projectsQuery.isPending ? (
          <LoadingState compact message="Cargando tus proyectos..." />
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
            description="Crea tu primer proyecto y empieza a dar forma a tus ideas de audio."
            icon={FolderOpen}
            title="Tu primer proyecto te espera"
          />
        ) : (
          <View style={styles.projectList}>
            {recentProjects.map((project, index) => (
              <ProjectCard index={index} key={project.id} project={project} />
            ))}
          </View>
        )}
      </View>

      <Animated.View entering={FadeInUp.delay(200).duration(460)}>
        <Card style={styles.tip} variant="soft">
          <View style={styles.tipIcon}>
            <Sparkles color={colors.accent} size={18} />
          </View>
          <View style={styles.tipText}>
            <AppText variant="bodyStrong">Un buen nombre abre camino</AppText>
            <AppText color={colors.textMuted} variant="caption">
              Usa títulos claros y descripciones breves para encontrar cada proyecto en segundos.
            </AppText>
          </View>
        </Card>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: 22,
    paddingBottom: 28,
    paddingTop: 10,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  headerText: {
    flex: 1,
    gap: 3,
  },
  headerActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  hero: {
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: 12,
    overflow: 'hidden',
    padding: 22,
  },
  heroOrb: {
    backgroundColor: colors.primaryGlow,
    borderRadius: 160,
    height: 240,
    position: 'absolute',
    right: -80,
    top: -120,
    width: 240,
  },
  heroLabel: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
  },
  heroTitle: {
    maxWidth: 280,
  },
  heroWave: {
    marginVertical: 2,
  },
  continueCard: {
    padding: 14,
  },
  continueRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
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
    gap: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    gap: 11,
    padding: 15,
  },
  statIcon: {
    alignItems: 'center',
    borderRadius: radii.sm,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  statText: {
    flex: 1,
    gap: 0,
  },
  section: {
    gap: 14,
  },
  projectList: {
    gap: 12,
  },
  tip: {
    flexDirection: 'row',
    gap: 12,
    padding: 15,
  },
  tipIcon: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: radii.sm,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  tipText: {
    flex: 1,
    gap: 2,
  },
});

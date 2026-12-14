import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import {
  AudioLines,
  CalendarDays,
  Clock,
  Mic,
} from 'lucide-react-native';
import { useEffect } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { useAudioFilesQuery } from '@/entities/audio';
import { getProjectColor, saveLastProjectId, useProjectQuery } from '@/entities/project';
import { useAuth } from '@/entities/user';
import { AudioFileCard } from '@/features/audio';
import { DeleteProjectAction } from '@/features/project/delete-project';
import { EditProjectAction } from '@/features/project/edit-project';
import { getErrorMessage } from '@/shared/api';
import { formatDate, formatRelativeDate, pluralize } from '@/shared/lib';
import { colors, gradients, radii, spacing } from '@/shared/theme';
import {
  AppText,
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingState,
  SkeletonList,
  Screen,
  SectionHeader,
} from '@/shared/ui';
import { PageHeader } from '@/widgets/app-header';

import { AddAudioCta } from './components/AddAudioCta';

export function ProjectDetailPage() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { user } = useAuth();
  const projectId = Array.isArray(id) ? id[0] : id;
  const projectQuery = useProjectQuery(projectId);
  const project = projectQuery.data;
  const audioFilesQuery = useAudioFilesQuery(projectId);
  const audioFiles = audioFilesQuery.data ?? [];
  const rememberedProjectId = project?.id;
  const projectTone = getProjectColor(projectId ?? '');
  const ownerKey = user?.email ?? null;

  // Solo se guarda cuando el proyecto cargó: un ID inexistente o sin acceso no
  // reemplaza la última preferencia válida. La cuenta separa la preferencia para
  // que no reaparezca al iniciar sesión con otro usuario.
  useEffect(() => {
    if (rememberedProjectId && ownerKey) {
      void saveLastProjectId(ownerKey, rememberedProjectId);
    }
  }, [ownerKey, rememberedProjectId]);

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/projects' as Href);
  };

  const openAnalysis = (analysisId: string) => {
    router.push(`/analyses/${analysisId}` as Href);
  };

  const refreshAll = () => {
    void projectQuery.refetch();
    void audioFilesQuery.refetch();
  };

  return (
    <Screen
      contentContainerStyle={styles.screen}
      padded
      refreshControl={
        project ? (
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={refreshAll}
            progressBackgroundColor={colors.surface}
            refreshing={projectQuery.isRefetching || audioFilesQuery.isRefetching}
            tintColor={colors.primary}
          />
        ) : undefined
      }
      scroll
    >
      <PageHeader onBack={goBack} title="Proyecto" />

      {!projectId ? (
        <ErrorState
          message="No encontramos el identificador del proyecto en la ruta."
          onRetry={goBack}
          retryLabel="Volver"
          title="Proyecto no disponible"
        />
      ) : projectQuery.isPending ? (
        <LoadingState message="Abriendo tu proyecto..." />
      ) : projectQuery.isError ? (
        <ErrorState
          message={getErrorMessage(projectQuery.error)}
          onRetry={() => {
            void projectQuery.refetch();
          }}
          title="No pudimos abrir el proyecto"
        />
      ) : project ? (
        <>
          {/* Una sola tarjeta: datos y acciones del proyecto arriba, "Graba tu voz" abajo. */}
          <Animated.View entering={FadeInUp.duration(420)}>
            <LinearGradient
              colors={gradients.feature}
              end={{ x: 1, y: 1 }}
              start={{ x: 0, y: 0 }}
              style={styles.hero}
            >
              <View style={styles.heroOrb} />

              <View style={styles.heroTopRow}>
                <View style={[styles.heroIcon, { backgroundColor: projectTone.bg }]}>
                  <AudioLines color={projectTone.fg} size={24} />
                </View>
                <View style={styles.heroActions}>
                  <EditProjectAction iconOnly project={project} />
                  <DeleteProjectAction
                    iconOnly
                    onDeleted={() => router.replace('/projects' as Href)}
                    project={project}
                  />
                </View>
              </View>

              <AppText style={styles.heroTitle} variant="title">
                {project.name}
              </AppText>
              <AppText
                color={project.description ? colors.textSecondary : colors.textFaint}
                numberOfLines={4}
                variant="body"
              >
                {project.description ?? 'Sin descripción. Toca el lápiz para añadir una.'}
              </AppText>

              <View style={styles.metaRow}>
                <View style={[styles.metaChip, styles.metaChipStrong]}>
                  <Mic color={colors.primary} size={13} />
                  <AppText color={colors.text} variant="caption">
                    {audioFiles.length} {pluralize(audioFiles.length, 'grabación', 'grabaciones')}
                  </AppText>
                </View>
                <View style={styles.metaChip}>
                  <CalendarDays color={colors.textSecondary} size={13} />
                  <AppText color={colors.textSecondary} variant="caption">
                    {formatDate(project.createdAt)}
                  </AppText>
                </View>
                <View style={styles.metaChip}>
                  <Clock color={colors.textSecondary} size={13} />
                  <AppText color={colors.textSecondary} variant="caption">
                    {formatRelativeDate(project.updatedAt)}
                  </AppText>
                </View>
              </View>

              <View style={styles.divider} />

              {/* Acción principal del proyecto: añadir una grabación (micrófono o archivo). */}
              <AddAudioCta
                onCreated={(analysis) => openAnalysis(analysis.analysisId)}
                projectId={project.id}
              />
            </LinearGradient>
          </Animated.View>

          <View style={styles.section}>
            <SectionHeader
              subtitle={
                audioFiles.length > 0
                  ? 'Toca ▶ para escuchar o «Ver análisis» para revisar la afinación'
                  : undefined
              }
              title="Grabaciones"
            />

            {audioFilesQuery.isPending ? (
              <SkeletonList count={2} label="Cargando grabaciones" />
            ) : audioFilesQuery.isError ? (
              <ErrorState
                compact
                message={getErrorMessage(audioFilesQuery.error)}
                onRetry={() => {
                  void audioFilesQuery.refetch();
                }}
                title="No pudimos cargar las grabaciones"
              />
            ) : audioFiles.length === 0 ? (
              <EmptyState
                compact
                description="Toca el micrófono para grabar o sube un WAV o MP3 de hasta 50 MB y 3 minutos."
                icon={Mic}
                title="Aún no hay grabaciones"
              />
            ) : (
              <View style={styles.audioList}>
                {audioFiles.map((audioFile, index) => (
                  <AudioFileCard
                    audioFile={audioFile}
                    index={index}
                    key={audioFile.id}
                    onAnalysisStarted={openAnalysis}
                    onOpenAnalysis={openAnalysis}
                  />
                ))}
              </View>
            )}

            {audioFilesQuery.isError && audioFiles.length > 0 ? (
              <InlineAlert message={getErrorMessage(audioFilesQuery.error)} />
            ) : null}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.xl,
    paddingBottom: 32,
    paddingTop: 10,
  },
  hero: {
    borderColor: colors.primaryBorder,
    borderRadius: radii.xxl,
    borderWidth: 1,
    gap: spacing.sm,
    overflow: 'hidden',
    padding: spacing.xl,
  },
  heroOrb: {
    backgroundColor: colors.primaryGlow,
    borderRadius: 150,
    height: 220,
    position: 'absolute',
    right: -70,
    top: -110,
    width: 220,
  },
  heroTopRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  heroActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  heroIcon: {
    alignItems: 'center',
    borderRadius: radii.lg,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  heroTitle: {
    maxWidth: 320,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 4,
  },
  metaChip: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  metaChipStrong: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  divider: {
    backgroundColor: colors.glassBorder,
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.md,
  },
  section: {
    gap: spacing.md,
  },
  audioList: {
    gap: spacing.md,
  },
});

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
import { saveLastProjectId, useProjectQuery } from '@/entities/project';
import { useAuth } from '@/entities/user';
import { AddAudioAction, AudioFileCard } from '@/features/audio';
import { DeleteProjectAction } from '@/features/project/delete-project';
import { EditProjectAction } from '@/features/project/edit-project';
import { getErrorMessage } from '@/shared/api';
import { formatDate, formatRelativeDate, pluralize } from '@/shared/lib';
import { colors, gradients, radii } from '@/shared/theme';
import {
  AppText,
  Card,
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingState,
  Screen,
  SectionHeader,
  Waveform,
} from '@/shared/ui';
import { PageHeader } from '@/widgets/app-header';

export function ProjectDetailPage() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { user } = useAuth();
  const projectId = Array.isArray(id) ? id[0] : id;
  const projectQuery = useProjectQuery(projectId);
  const project = projectQuery.data;
  const audioFilesQuery = useAudioFilesQuery(projectId);
  const audioFiles = audioFilesQuery.data ?? [];
  const rememberedProjectId = project?.id;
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
      <PageHeader onBack={goBack} subtitle="Detalle del proyecto" title="Proyecto" />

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
          <Animated.View entering={FadeInUp.duration(420)}>
            <LinearGradient
              colors={gradients.heroSoft}
              end={{ x: 1, y: 1 }}
              start={{ x: 0, y: 0 }}
              style={styles.hero}
            >
              <View style={styles.heroOrb} />

              <View style={styles.heroIcon}>
                <AudioLines color={colors.white} size={24} />
              </View>

              <AppText color={colors.textSecondary} variant="overline">
                PROYECTO
              </AppText>
              <AppText style={styles.heroTitle} variant="title">
                {project.name}
              </AppText>
              <AppText color={colors.textSecondary} variant="caption">
                Actualizado {formatRelativeDate(project.updatedAt)}
              </AppText>

              <Waveform
                animated
                bars={30}
                color={colors.textMuted}
                height={30}
                style={styles.heroWave}
              />
            </LinearGradient>
          </Animated.View>

          <View style={styles.section}>
            <SectionHeader title="Descripción" />
            <Card variant="soft">
              <AppText
                color={project.description ? colors.textSecondary : colors.textFaint}
                variant="body"
              >
                {project.description ?? 'Este proyecto todavía no tiene una descripción.'}
              </AppText>
            </Card>
          </View>

          <View style={styles.metaRow}>
            <Card style={styles.metaCard} variant="soft">
              <View style={styles.metaIcon}>
                <CalendarDays color={colors.primary} size={17} />
              </View>
              <AppText color={colors.textMuted} variant="caption">
                Creado
              </AppText>
              <AppText variant="bodyStrong">{formatDate(project.createdAt)}</AppText>
            </Card>

            <Card style={styles.metaCard} variant="soft">
              <View style={styles.metaIcon}>
                <Clock color={colors.accent} size={17} />
              </View>
              <AppText color={colors.textMuted} variant="caption">
                Actualizado
              </AppText>
              <AppText variant="bodyStrong">{formatDate(project.updatedAt)}</AppText>
            </Card>
          </View>

          <View style={styles.section}>
            <SectionHeader
              action={
                <AddAudioAction
                  label="Añadir"
                  onCreated={(analysis) => openAnalysis(analysis.analysisId)}
                  projectId={project.id}
                  size="sm"
                />
              }
              subtitle={
                audioFiles.length > 0
                  ? `${audioFiles.length} ${pluralize(
                      audioFiles.length,
                      'grabación',
                      'grabaciones',
                    )} en este proyecto`
                  : 'Graba o sube un WAV/MP3 para analizarlo'
              }
              title="Grabaciones"
            />

            {audioFilesQuery.isPending ? (
              <LoadingState compact message="Cargando grabaciones..." />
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
                action={
                  <AddAudioAction
                    label="Añadir grabación"
                    onCreated={(analysis) => openAnalysis(analysis.analysisId)}
                    projectId={project.id}
                    size="sm"
                    variant="secondary"
                  />
                }
                compact
                description="Graba con el micrófono o selecciona un archivo WAV o MP3 de hasta 50 MB y 3 minutos."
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

          <View style={styles.actions}>
            <EditProjectAction project={project} />
            <DeleteProjectAction
              onDeleted={() => router.replace('/projects' as Href)}
              project={project}
            />
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: 20,
    paddingBottom: 32,
    paddingTop: 10,
  },
  hero: {
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: 7,
    overflow: 'hidden',
    padding: 22,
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
  heroIcon: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderRadius: radii.md,
    borderWidth: 1,
    height: 46,
    justifyContent: 'center',
    marginBottom: 4,
    width: 46,
  },
  heroTitle: {
    maxWidth: 300,
  },
  heroWave: {
    marginTop: 8,
  },
  section: {
    gap: 10,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metaCard: {
    flex: 1,
    gap: 3,
    padding: 15,
  },
  metaIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.sm,
    height: 32,
    justifyContent: 'center',
    marginBottom: 3,
    width: 32,
  },
  audioList: {
    gap: 12,
  },
  actions: {
    gap: 10,
    marginTop: 2,
  },
});

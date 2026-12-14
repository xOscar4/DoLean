import { router, useLocalSearchParams } from 'expo-router';
import { AudioLines, Download, ScanSearch, Share2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, RefreshControl, StyleSheet, View } from 'react-native';

import { downloadAudioFile, useAudioFileQuery } from '@/entities/audio';
import {
  downloadVersionFile,
  getVersionFileName,
  useCorrectionVersionsQuery,
  VersionList,
} from '@/entities/correction';
import {
  ABComparePlayer,
  useSaveFile,
  useShareFile,
  type ABSource,
  type ExportableFile,
} from '@/features/audio';
import { useAnalyzeVersion, type AnalyzeVersionStage } from '@/features/correction';
import { getErrorMessage, normalizeApiError } from '@/shared/api';
import { colors, spacing } from '@/shared/theme';
import {
  Button,
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingState,
  Screen,
  SectionHeader,
} from '@/shared/ui';
import { PageHeader } from '@/widgets/app-header';

function firstParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isNotFound(error: unknown): boolean {
  return normalizeApiError(error).status === 404;
}

function analyzeStageLabel(stage: AnalyzeVersionStage, uploadRatio: number | null): string {
  switch (stage) {
    case 'downloading':
      return 'Descargando la versión...';
    case 'uploading':
      return uploadRatio !== null
        ? `Subiendo al proyecto... ${Math.round(uploadRatio * 100)} %`
        : 'Subiendo al proyecto...';
    case 'starting':
      return 'Iniciando el análisis...';
  }
}

/**
 * Versiones corregidas de un audio y comparación A/B con el original.
 * La page compone: datos (entities/audio, entities/correction) + reproductor A/B y
 * guardar/compartir genéricos (features/audio), que no conocen las versiones.
 */
export function VersionsPage() {
  const params = useLocalSearchParams<{
    audioFileId?: string | string[];
    versionId?: string | string[];
  }>();
  const audioFileId = firstParam(params.audioFileId);
  const requestedVersionId = firstParam(params.versionId);

  const audioFileQuery = useAudioFileQuery(audioFileId);
  const versionsQuery = useCorrectionVersionsQuery(audioFileId);
  const audioFile = audioFileQuery.data;
  const versions = useMemo(() => versionsQuery.data ?? [], [versionsQuery.data]);

  // Selección: la elegida por el usuario; si no, la pedida por parámetro; si no, la más reciente.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const requestedVersion = requestedVersionId
    ? versions.find((version) => version.id === requestedVersionId)
    : undefined;
  const selected =
    versions.find((version) => version.id === selectedId) ??
    requestedVersion ??
    versions[0] ??
    null;
  const requestedMissing =
    Boolean(requestedVersionId) && versionsQuery.isSuccess && versions.length > 0 && !requestedVersion;

  const sourceA = useMemo<ABSource | null>(
    () =>
      audioFile
        ? {
            id: `original-${audioFile.id}`,
            label: 'Original',
            download: () => downloadAudioFile(audioFile),
          }
        : null,
    [audioFile],
  );

  const sourceB = useMemo<ABSource | null>(
    () =>
      selected
        ? {
            id: `version-${selected.id}`,
            label: 'Corregida',
            download: () => downloadVersionFile(selected),
          }
        : null,
    [selected],
  );

  const exportable = useMemo<ExportableFile | null>(
    () =>
      selected
        ? {
            fileName: getVersionFileName(selected),
            contentType: selected.contentType || 'audio/wav',
            download: () => downloadVersionFile(selected),
            shareDialogTitle: 'Compartir versión corregida',
            saveDialogTitle: 'Guardar versión corregida',
          }
        : null,
    [selected],
  );
  const saving = useSaveFile(exportable);
  const sharing = useShareFile(exportable);
  const analyzing = useAnalyzeVersion();

  // La lista viene de la más reciente a la más antigua: la más antigua es la versión 1.
  const selectedNumber = selected ? versions.length - versions.indexOf(selected) : 0;

  const confirmAnalyzeVersion = () => {
    if (!selected || !audioFile || analyzing.isRunning) {
      return;
    }

    Alert.alert(
      'Analizar esta versión',
      `Se guardará una copia de la versión V${selectedNumber} como grabación nueva en el mismo proyecto y se analizará. Desde ese análisis podrás volver a corregirla. La copia ocupa espacio en tu almacenamiento.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Analizar',
          onPress: () => {
            void analyzing
              .analyze({ version: selected, sourceAudioFile: audioFile, versionNumber: selectedNumber })
              .then((analysisId) => {
                if (analysisId) {
                  router.push({ pathname: '/analyses/[id]', params: { id: analysisId } });
                }
              });
          },
        },
      ],
    );
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/projects');
  };

  const refresh = () => {
    void audioFileQuery.refetch();
    void versionsQuery.refetch();
  };

  const renderContent = () => {
    if (!audioFileId) {
      return (
        <ErrorState
          message="No encontramos el identificador del audio en la ruta."
          onRetry={goBack}
          retryLabel="Volver"
          title="Versiones no disponibles"
        />
      );
    }

    if (audioFileQuery.isPending || versionsQuery.isPending) {
      return <LoadingState message="Cargando versiones corregidas..." />;
    }

    const failedQuery = audioFileQuery.isError
      ? audioFileQuery
      : versionsQuery.isError
        ? versionsQuery
        : null;

    if (failedQuery) {
      if (isNotFound(failedQuery.error)) {
        return (
          <ErrorState
            message="El archivo de audio no existe o ya no está disponible en tu cuenta."
            onRetry={goBack}
            retryLabel="Volver"
            title="Archivo no encontrado"
          />
        );
      }

      return (
        <ErrorState
          message={getErrorMessage(failedQuery.error)}
          onRetry={refresh}
          title="No pudimos cargar las versiones"
        />
      );
    }

    if (versions.length === 0 || !sourceA || !sourceB) {
      return (
        <>
          <EmptyState
            action={
              <Button label="Volver" onPress={goBack} size="sm" variant="secondary" />
            }
            description="Aún no hay versiones corregidas. Créalas desde «Corregir afinación» en un análisis completado."
            icon={AudioLines}
            title="Sin versiones corregidas"
          />
          <InlineAlert
            message="La corrección se procesa en el servidor: una versión solo aparece aquí cuando el servidor termina el trabajo. Desliza hacia abajo para actualizar."
            tone="info"
          />
        </>
      );
    }

    return (
      <>
        {requestedMissing ? (
          <InlineAlert
            message="Versión no encontrada. Se muestra la versión corregida más reciente."
            tone="warning"
          />
        ) : null}

        {/* 1. Elegir versión (fichas horizontales). */}
        <View style={styles.section}>
          <SectionHeader
            subtitle={
              versions.length > 1
                ? `${versions.length} versiones · la elegida suena en B`
                : 'La versión suena en B'
            }
            title="Versión corregida"
          />
          <VersionList
            onSelect={(version) => setSelectedId(version.id)}
            selectedId={selected?.id ?? null}
            versions={versions}
          />
        </View>

        {/* 2. Comparar con el original. */}
        <ABComparePlayer sourceA={sourceA} sourceB={sourceB} />

        {/* 3. Acciones sobre la versión elegida, en una sola fila. */}
        <View style={styles.actions}>
          <Button
            accessibilityLabel="Descargar la versión corregida"
            icon={<Download color={colors.text} size={17} />}
            loading={saving.downloading}
            onPress={() => {
              void saving.download();
            }}
            variant="secondary"
          />
          <Button
            accessibilityLabel="Compartir la versión corregida"
            icon={<Share2 color={colors.text} size={17} />}
            loading={sharing.sharing}
            onPress={() => {
              void sharing.share();
            }}
            variant="secondary"
          />
          <View style={styles.action}>
            <Button
              fullWidth
              icon={<ScanSearch color={colors.onPrimary} size={16} />}
              label={
                analyzing.stage
                  ? analyzeStageLabel(analyzing.stage, analyzing.uploadRatio)
                  : `Analizar V${selectedNumber}`
              }
              loading={analyzing.isRunning}
              onPress={confirmAnalyzeVersion}
            />
          </View>
        </View>
        <InlineAlert message={saving.error} />
        <InlineAlert message={sharing.error} />
        <InlineAlert message={analyzing.error} />
      </>
    );
  };

  return (
    <Screen
      contentContainerStyle={styles.screen}
      padded
      refreshControl={
        audioFileId ? (
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={refresh}
            progressBackgroundColor={colors.surface}
            refreshing={audioFileQuery.isRefetching || versionsQuery.isRefetching}
            tintColor={colors.primary}
          />
        ) : undefined
      }
      scroll
    >
      <PageHeader
        onBack={goBack}
        subtitle={audioFile?.originalFilename ?? 'Compara el original con la versión corregida'}
        title="Versiones corregidas"
      />

      {renderContent()}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
    paddingTop: 10,
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
  },
  section: {
    gap: spacing.md,
  },
});

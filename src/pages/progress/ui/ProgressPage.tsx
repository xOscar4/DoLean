import { router } from 'expo-router';
import {
  ChevronRight,
  Minus,
  TrendingDown,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { useProgressQuery, type ProgressItem, type ProgressTrend } from '@/entities/progress';
import { getErrorMessage } from '@/shared/api';
import { formatRelativeDate } from '@/shared/lib';
import { colors, radii } from '@/shared/theme';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SectionHeader,
  SegmentedControl,
} from '@/shared/ui';
import { PageHeader } from '@/widgets/app-header';

type Period = '30' | '90' | 'all';

const PERIOD_OPTIONS = [
  { value: '30', label: '30 días' },
  { value: '90', label: '90 días' },
  { value: 'all', label: 'Todo' },
] as const;

const MAX_WEEKS = 8;
const MAX_RECENT = 20;

const TREND_INFO: Record<ProgressTrend, { label: string; icon: LucideIcon; color: string }> = {
  mejorando: { label: 'Mejorando', icon: TrendingUp, color: colors.success },
  estable: { label: 'Estable', icon: Minus, color: colors.info },
  empeorando: { label: 'Empeorando', icon: TrendingDown, color: colors.warning },
  sin_datos: { label: 'Faltan datos', icon: Minus, color: colors.textMuted },
};

function scoreColor(score: number): string {
  if (score >= 75) {
    return colors.success;
  }

  return score >= 40 ? colors.warning : colors.danger;
}

/** `week_start` es una fecha sin hora ("2026-11-23"): se muestra como "23/11" sin pasar por zonas horarias. */
function formatWeek(value: string): string {
  const [, month, day] = value.split('-');
  return month && day ? `${day}/${month}` : value;
}

function formatScore(value: number | null): string {
  return value === null ? '—' : String(Math.round(value));
}

interface StatProps {
  label: string;
  value: string;
}

function Stat({ label, value }: StatProps) {
  return (
    <View style={styles.stat}>
      <AppText variant="subtitle">{value}</AppText>
      <AppText color={colors.textMuted} variant="caption">
        {label}
      </AppText>
    </View>
  );
}

function RecordingRow({ item }: { item: ProgressItem }) {
  return (
    <Pressable
      accessibilityLabel={`Abrir análisis de ${item.audioFilename}`}
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/analyses/[id]', params: { id: item.analysisId } })}
      style={({ pressed }) => [styles.recording, pressed ? styles.pressed : null]}
    >
      <View style={[styles.scoreBadge, { borderColor: scoreColor(item.tuningScore) }]}>
        <AppText style={{ color: scoreColor(item.tuningScore) }} variant="bodyStrong">
          {Math.round(item.tuningScore)}
        </AppText>
      </View>
      <View style={styles.flex}>
        <AppText numberOfLines={1} variant="bodyStrong">
          {item.audioFilename}
        </AppText>
        <AppText color={colors.textMuted} numberOfLines={1} variant="caption">
          {item.projectName} · {item.scoreLabel ?? 'Sin etiqueta'} ·{' '}
          {formatRelativeDate(item.analyzedAt)}
        </AppText>
      </View>
      <ChevronRight color={colors.textFaint} size={18} />
    </Pressable>
  );
}

/** Historial de puntuaciones de afinación (`GET /users/me/progress`). */
export function ProgressPage() {
  const [period, setPeriod] = useState<Period>('90');
  const progressQuery = useProgressQuery({ days: period === 'all' ? undefined : Number(period) });
  const progress = progressQuery.data;

  const weeks = useMemo(() => (progress?.weekly ?? []).slice(-MAX_WEEKS), [progress?.weekly]);
  const recent = useMemo(
    () => [...(progress?.items ?? [])].reverse().slice(0, MAX_RECENT),
    [progress?.items],
  );

  const summary = progress?.summary;
  const trend = TREND_INFO[summary?.trend ?? 'sin_datos'];
  const TrendIcon = trend.icon;

  return (
    <Screen
      contentContainerStyle={styles.screen}
      padded
      refreshControl={
        <RefreshControl
          colors={[colors.primary]}
          onRefresh={() => {
            void progressQuery.refetch();
          }}
          progressBackgroundColor={colors.surface}
          refreshing={progressQuery.isRefetching}
          tintColor={colors.primary}
        />
      }
      scroll
    >
      <PageHeader subtitle="Cómo evoluciona tu afinación" title="Progreso" />

      <SegmentedControl
        accessibilityLabel="Periodo"
        onChange={setPeriod}
        options={PERIOD_OPTIONS}
        value={period}
      />

      {progressQuery.isPending ? (
        <LoadingState message="Cargando tu progreso..." />
      ) : progressQuery.isError ? (
        <ErrorState
          message={getErrorMessage(progressQuery.error)}
          onRetry={() => {
            void progressQuery.refetch();
          }}
          title="No pudimos cargar tu progreso"
        />
      ) : !summary || summary.recordings === 0 ? (
        <EmptyState
          action={
            <Button
              label="Ir a proyectos"
              onPress={() => router.push('/projects')}
              size="sm"
              variant="secondary"
            />
          }
          description="Sube o graba un audio y analízalo: cada análisis completado suma una puntuación a tu historial."
          icon={Trophy}
          title="Aún no hay grabaciones analizadas"
        />
      ) : (
        <>
          <Card style={styles.summaryCard} variant="highlight">
            <View style={styles.summaryHeader}>
              <View style={styles.flex}>
                <AppText color={colors.textMuted} variant="caption">
                  Puntuación media
                </AppText>
                <AppText variant="display">{formatScore(summary.averageScore)}</AppText>
              </View>
              <View style={[styles.trendPill, { borderColor: trend.color }]}>
                <TrendIcon color={trend.color} size={16} />
                <AppText style={{ color: trend.color }} variant="bodyStrong">
                  {trend.label}
                </AppText>
              </View>
            </View>

            <View style={styles.statsRow}>
              <Stat label="Grabaciones" value={String(summary.recordings)} />
              <Stat label="Mejor" value={formatScore(summary.bestScore)} />
              <Stat label="Última" value={formatScore(summary.latestScore)} />
              <Stat
                label="Mejora"
                value={
                  summary.improvement === null
                    ? '—'
                    : `${summary.improvement > 0 ? '+' : ''}${Math.round(summary.improvement)}`
                }
              />
            </View>

            <AppText color={colors.textMuted} variant="caption">
              {summary.trend === 'sin_datos'
                ? 'La tendencia aparece con al menos 3 grabaciones analizadas.'
                : 'La tendencia compara tus 3 últimas grabaciones con las 3 anteriores.'}
              {summary.averageMeanAbsCents !== null
                ? ` Desvío medio: ${Math.round(summary.averageMeanAbsCents)} ¢.`
                : ''}
            </AppText>
          </Card>

          {weeks.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader subtitle="Puntuación media por semana" title="Evolución" />
              <Card style={styles.chartCard} variant="surface">
                <View style={styles.chart}>
                  {weeks.map((week) => (
                    <View key={week.weekStart} style={styles.barColumn}>
                      <AppText color={colors.textMuted} variant="caption">
                        {Math.round(week.averageScore)}
                      </AppText>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              backgroundColor: scoreColor(week.averageScore),
                              height: `${Math.max(4, Math.min(100, week.averageScore))}%`,
                            },
                          ]}
                        />
                      </View>
                      <AppText color={colors.textFaint} numberOfLines={1} variant="caption">
                        {formatWeek(week.weekStart)}
                      </AppText>
                    </View>
                  ))}
                </View>
              </Card>
            </View>
          ) : null}

          <View style={styles.section}>
            <SectionHeader
              subtitle={`Las ${recent.length} más recientes · toca para ver el análisis`}
              title="Grabaciones"
            />
            <Card padded={false} style={styles.listCard} variant="surface">
              {recent.map((item) => (
                <RecordingRow item={item} key={item.analysisId} />
              ))}
            </Card>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: 18,
    paddingBottom: 32,
    paddingTop: 10,
  },
  flex: {
    flex: 1,
  },
  summaryCard: {
    gap: 14,
    padding: 18,
  },
  summaryHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  trendPill: {
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stat: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },
  section: {
    gap: 10,
  },
  chartCard: {
    padding: 14,
  },
  chart: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 8,
    height: 160,
  },
  barColumn: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
    height: '100%',
  },
  barTrack: {
    backgroundColor: colors.track,
    borderRadius: radii.sm,
    flex: 1,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    width: '100%',
  },
  barFill: {
    borderRadius: radii.sm,
    width: '100%',
  },
  listCard: {
    padding: 0,
  },
  recording: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pressed: {
    backgroundColor: colors.glass,
  },
  scoreBadge: {
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 2,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
});

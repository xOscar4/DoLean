import { router } from 'expo-router';
import {
  ChevronRight,
  Minus,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { getScoreColor, type ProgressSummary, type ProgressTrend } from '@/entities/progress';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, Card, ScoreRing } from '@/shared/ui';

const TREND: Record<ProgressTrend, { label: string; icon: LucideIcon; color: string }> = {
  mejorando: { label: 'Mejorando', icon: TrendingUp, color: colors.success },
  estable: { label: 'Estable', icon: Minus, color: colors.info },
  empeorando: { label: 'Bajando', icon: TrendingDown, color: colors.warning },
  sin_datos: { label: 'Graba más para ver tu tendencia', icon: Minus, color: colors.textMuted },
};

interface TuningScoreCardProps {
  summary: ProgressSummary | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function TuningScoreCard({ summary, isLoading, error, onRetry }: TuningScoreCardProps) {
  const hasScore = summary !== null && summary.latestScore !== null && summary.recordings > 0;

  const renderBody = () => {
    if (isLoading) {
      return (
        <AppText color={colors.textMuted} variant="caption">
          Cargando tu afinación...
        </AppText>
      );
    }

    if (error) {
      return (
        <Pressable accessibilityRole="button" onPress={onRetry}>
          <AppText color={colors.textMuted} variant="caption">
            No pudimos cargar tu progreso.{' '}
            <AppText color={colors.primary} variant="caption">
              Reintentar
            </AppText>
          </AppText>
        </Pressable>
      );
    }

    if (!hasScore || summary.latestScore === null) {
      return (
        <AppText color={colors.textMuted} variant="caption">
          Graba tu primera toma y aquí verás tu puntuación de afinación.
        </AppText>
      );
    }

    const trend = TREND[summary.trend];
    const TrendIcon = trend.icon;
    const improvement =
      summary.improvement !== null && summary.recordings > 1
        ? `${summary.improvement > 0 ? '+' : ''}${Math.round(summary.improvement)} pts desde tu primera grabación`
        : null;

    return (
      <View style={styles.row}>
        <ScoreRing color={getScoreColor(summary.latestScore)} value={summary.latestScore} />
        <View style={styles.details}>
          <View style={[styles.trendChip, { borderColor: trend.color }]}>
            <TrendIcon color={trend.color} size={14} />
            <AppText style={{ color: trend.color }} variant="label">
              {trend.label}
            </AppText>
          </View>
          {improvement ? (
            <AppText color={colors.textSecondary} variant="caption">
              {improvement}
            </AppText>
          ) : null}
          <AppText color={colors.textMuted} variant="caption">
            Promedio {summary.averageScore !== null ? Math.round(summary.averageScore) : '—'} ·{' '}
            {summary.recordings} {summary.recordings === 1 ? 'grabación' : 'grabaciones'}
          </AppText>
        </View>
      </View>
    );
  };

  return (
    <Pressable
      accessibilityHint="Abre tu progreso de afinación"
      accessibilityRole="button"
      onPress={() => router.navigate('/progress')}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Card style={styles.card} variant="soft">
        <View style={styles.header}>
          <AppText variant="bodyStrong">Tu afinación</AppText>
          <View style={styles.link}>
            <AppText color={colors.primary} variant="label">
              Ver progreso
            </AppText>
            <ChevronRight color={colors.primary} size={16} />
          </View>
        </View>
        {renderBody()}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
    padding: 16,
  },
  pressed: {
    opacity: 0.9,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  link: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xxs,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.lg,
  },
  details: {
    flex: 1,
    gap: spacing.sm,
  },
  trendChip: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
});

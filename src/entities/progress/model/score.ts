import { colors } from '@/shared/theme';

/** Color de una puntuación de afinación (0–100): verde ≥ 75, ámbar ≥ 40, rojo por debajo. */
export function getScoreColor(score: number): string {
  if (score >= 75) {
    return colors.success;
  }

  return score >= 40 ? colors.warning : colors.danger;
}

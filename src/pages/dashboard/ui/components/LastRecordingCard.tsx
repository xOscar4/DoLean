import { router } from 'expo-router';
import { AudioLines, BarChart3, Wand2 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { getScoreColor, type ProgressItem } from '@/entities/progress';
import { formatRelativeDate } from '@/shared/lib';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, Button, Card } from '@/shared/ui';

interface LastRecordingCardProps {
  item: ProgressItem;
}

/** "Continúa donde lo dejaste": el último análisis, a un toque de verlo o corregirlo. */
export function LastRecordingCard({ item }: LastRecordingCardProps) {
  const color = getScoreColor(item.tuningScore);

  return (
    <Card style={styles.card} variant="soft">
      <AppText color={colors.primary} variant="overline">
        CONTINÚA DONDE LO DEJASTE
      </AppText>

      <View style={styles.row}>
        <View style={styles.icon}>
          <AudioLines color={colors.primary} size={20} />
        </View>
        <View style={styles.text}>
          <AppText numberOfLines={1} variant="bodyStrong">
            {item.audioFilename}
          </AppText>
          <AppText color={colors.textMuted} numberOfLines={1} variant="caption">
            {item.projectName} · {formatRelativeDate(item.analyzedAt)}
          </AppText>
        </View>
        <View style={[styles.score, { borderColor: color }]}>
          <AppText style={{ color }} variant="bodyStrong">
            {Math.round(item.tuningScore)}
          </AppText>
        </View>
      </View>

      <View style={styles.actions}>
        <View style={styles.action}>
          <Button
            fullWidth
            icon={<BarChart3 color={colors.text} size={16} />}
            label="Ver análisis"
            onPress={() =>
              router.push({ pathname: '/analyses/[id]', params: { id: item.analysisId } })
            }
            size="sm"
            variant="secondary"
          />
        </View>
        <View style={styles.action}>
          <Button
            fullWidth
            icon={<Wand2 color={colors.onPrimary} size={16} />}
            label="Corregir"
            onPress={() =>
              router.push({
                pathname: '/corrections/[analysisId]',
                params: { analysisId: item.analysisId },
              })
            }
            size="sm"
          />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: 16,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  text: {
    flex: 1,
    gap: spacing.xxs,
  },
  score: {
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 2,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  action: {
    flex: 1,
  },
});

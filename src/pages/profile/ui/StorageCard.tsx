import { HardDrive } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useStorageUsageQuery } from '@/entities/user';
import { getErrorMessage } from '@/shared/api';
import { formatBytes } from '@/shared/lib';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, Button, Card, InlineAlert } from '@/shared/ui';

function barColor(percent: number): string {
  if (percent >= 90) {
    return colors.danger;
  }

  return percent >= 70 ? colors.warning : colors.accent;
}

/** `GET /users/me/storage`: cuota de audios originales y versiones corregidas. */
export function StorageCard() {
  const storageQuery = useStorageUsageQuery();
  const usage = storageQuery.data;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <HardDrive color={colors.textMuted} size={18} />
        <AppText style={styles.flex} variant="bodyStrong">
          Espacio usado
        </AppText>
        {storageQuery.isFetching ? <ActivityIndicator color={colors.info} size="small" /> : null}
      </View>

      {usage ? (
        <>
          <AppText variant="subtitle">
            {formatBytes(usage.usedBytes)} de {formatBytes(usage.quotaBytes)}
          </AppText>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  backgroundColor: barColor(usage.percent),
                  width: `${Math.max(2, Math.min(100, usage.percent))}%`,
                },
              ]}
            />
          </View>
          <AppText color={colors.textMuted} variant="caption">
            {Math.round(usage.percent)} % · {usage.audioFiles}{' '}
            {usage.audioFiles === 1 ? 'grabación' : 'grabaciones'} · {usage.versions}{' '}
            {usage.versions === 1 ? 'versión corregida' : 'versiones corregidas'}
          </AppText>
          {usage.percent >= 90 ? (
            <InlineAlert
              message="Te queda poco espacio. Borra grabaciones o proyectos que ya no uses para poder subir más audios."
              tone="warning"
            />
          ) : null}
        </>
      ) : storageQuery.isError ? (
        <>
          <InlineAlert message={getErrorMessage(storageQuery.error)} />
          <Button
            label="Reintentar"
            onPress={() => {
              void storageQuery.refetch();
            }}
            size="sm"
            variant="secondary"
          />
        </>
      ) : (
        <AppText color={colors.textMuted} variant="caption">
          Consultando el espacio usado...
        </AppText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
  track: {
    backgroundColor: colors.track,
    borderRadius: radii.pill,
    height: 8,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: radii.pill,
    height: '100%',
  },
});

import { Lightbulb } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/shared/theme';
import { AppText, Card } from '@/shared/ui';

/** Consejos fijos de la app (no son datos del backend). Cambian una vez al día. */
const TIPS = [
  {
    title: 'Calienta antes de grabar',
    body: 'Cinco minutos de vocalización suave ayudan a que las primeras notas salgan afinadas.',
  },
  {
    title: 'Graba sin eco',
    body: 'Un cuarto con cortinas o muebles da una señal más limpia y un análisis más preciso.',
  },
  {
    title: 'Distancia constante',
    body: 'Mantén el micrófono a un palmo de la boca durante toda la toma.',
  },
  {
    title: 'Escucha tus notas largas',
    body: 'Las notas sostenidas son donde más se nota la desafinación: revísalas en el análisis.',
  },
  {
    title: 'Si suena artificial, suaviza',
    body: 'Baja la fuerza de la corrección o usa el modo natural para conservar tu vibrato.',
  },
  {
    title: 'Respira desde el diafragma',
    body: 'Un aire estable sostiene la altura de la nota y reduce las caídas al final de cada frase.',
  },
  {
    title: 'Compara tu progreso',
    body: 'Graba la misma canción cada semana y mira en Progreso cómo sube tu puntuación.',
  },
] as const;

function tipOfTheDay() {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / 86_400_000);
  return TIPS[dayOfYear % TIPS.length];
}

export function DailyTipCard() {
  const [tip] = useState(tipOfTheDay);

  return (
    <Card style={styles.card} variant="soft">
      <View style={styles.icon}>
        <Lightbulb color={colors.accent} size={18} />
      </View>
      <View style={styles.text}>
        <AppText color={colors.accent} variant="overline">
          CONSEJO DEL DÍA
        </AppText>
        <AppText variant="bodyStrong">{tip.title}</AppText>
        <AppText color={colors.textMuted} variant="caption">
          {tip.body}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: 15,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: radii.sm,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  text: {
    flex: 1,
    gap: spacing.xxs,
  },
});

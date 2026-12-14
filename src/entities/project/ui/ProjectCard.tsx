import { router, type Href } from 'expo-router';
import { AudioLines, CalendarDays, ChevronRight, Clock } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInUp,
  FadeOut,
  Layout,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { formatDate, formatRelativeDate } from '@/shared/lib';
import { colors, radii, shadows, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import { getProjectColor } from '../model/project-color';
import type { Project } from '../model/types';

interface ProjectCardProps {
  project: Project;
  index?: number;
  compact?: boolean;
}

export function ProjectCard({ project, index = 0, compact = false }: ProjectCardProps) {
  const scale = useSharedValue(1);
  const tone = getProjectColor(project.id);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      entering={FadeInUp.delay(Math.min(index, 8) * 55).duration(420)}
      exiting={FadeOut.duration(180)}
      layout={Layout.springify().damping(18)}
      style={animatedStyle}
    >
      <Pressable
        accessibilityHint="Abre el detalle del proyecto"
        accessibilityLabel={`Proyecto ${project.name}`}
        accessibilityRole="button"
        onPress={() => router.push(`/projects/${project.id}` as Href)}
        onPressIn={() => {
          scale.set(withSpring(0.985, { damping: 18, stiffness: 240 }));
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { damping: 18, stiffness: 240 }));
        }}
        style={[styles.card, compact && styles.cardCompact]}
      >
        {/* Franja y brillo del color propio del proyecto. */}
        <View style={[styles.accent, { backgroundColor: tone.fg }]} />
        <View pointerEvents="none" style={[styles.glow, { backgroundColor: tone.bg }]} />

        <View style={styles.top}>
          <View
            style={[
              styles.iconWrap,
              { backgroundColor: tone.bg, borderColor: tone.fg },
              compact && styles.iconWrapCompact,
            ]}
          >
            <AudioLines color={tone.fg} size={compact ? 19 : 24} />
          </View>

          <View style={styles.content}>
            <AppText numberOfLines={1} variant="subtitle">
              {project.name}
            </AppText>
            <AppText
              color={project.description ? colors.textSecondary : colors.textFaint}
              numberOfLines={compact ? 1 : 2}
              variant="caption"
            >
              {project.description ?? 'Sin descripción'}
            </AppText>
          </View>

          <View style={styles.chevron}>
            <ChevronRight color={colors.textSecondary} size={18} />
          </View>
        </View>

        {compact ? null : (
          <View style={styles.metaRow}>
            <View style={[styles.chip, { backgroundColor: tone.bg }]}>
              <Clock color={tone.fg} size={12} />
              <AppText color={colors.text} variant="caption">
                {formatRelativeDate(project.updatedAt)}
              </AppText>
            </View>
            <View style={styles.chip}>
              <CalendarDays color={colors.textMuted} size={12} />
              <AppText color={colors.textMuted} variant="caption">
                Creado {formatDate(project.createdAt)}
              </AppText>
            </View>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.md,
    overflow: 'hidden',
    paddingBottom: 14,
    paddingLeft: 18,
    paddingRight: 14,
    paddingTop: 14,
    ...shadows.card,
  },
  cardCompact: {
    paddingBottom: 12,
    paddingTop: 12,
  },
  accent: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    top: 0,
    width: 4,
  },
  glow: {
    borderRadius: 90,
    height: 150,
    opacity: 0.6,
    position: 'absolute',
    right: -60,
    top: -80,
    width: 150,
  },
  top: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.lg,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: radii.lg,
    borderWidth: 1,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  iconWrapCompact: {
    borderRadius: radii.md,
    height: 42,
    width: 42,
  },
  content: {
    flex: 1,
    gap: spacing.xs,
  },
  chevron: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderRadius: 16,
    borderWidth: 1,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderRadius: radii.pill,
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});

import { router, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { AudioLines, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInUp,
  FadeOut,
  Layout,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { formatRelativeDate } from '@/shared/lib';
import { colors, gradients, radii, shadows } from '@/shared/theme';
import { AppText } from '@/shared/ui';

import type { Project } from '../model/types';

interface ProjectCardProps {
  project: Project;
  index?: number;
  compact?: boolean;
}

export function ProjectCard({ project, index = 0, compact = false }: ProjectCardProps) {
  const scale = useSharedValue(1);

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
        <LinearGradient
          colors={gradients.heroSoft}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={[styles.iconWrap, compact && styles.iconWrapCompact]}
        >
          <AudioLines color={colors.primary} size={compact ? 19 : 22} />
        </LinearGradient>

        <View style={styles.content}>
          <AppText numberOfLines={1} variant="bodyStrong">
            {project.name}
          </AppText>
          <AppText
            color={project.description ? colors.textMuted : colors.textFaint}
            numberOfLines={compact ? 1 : 2}
            style={styles.description}
            variant="caption"
          >
            {project.description ?? 'Sin descripción'}
          </AppText>
          <AppText color={colors.textFaint} style={styles.meta} variant="caption">
            Actualizado {formatRelativeDate(project.updatedAt)}
          </AppText>
        </View>

        <ChevronRight color={colors.textFaint} size={20} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    padding: 15,
    ...shadows.card,
  },
  cardCompact: {
    padding: 12,
  },
  iconWrap: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  iconWrapCompact: {
    borderRadius: radii.sm,
    height: 42,
    width: 42,
  },
  content: {
    flex: 1,
    gap: 2,
  },
  description: {
    marginTop: 1,
  },
  meta: {
    marginTop: 4,
  },
});

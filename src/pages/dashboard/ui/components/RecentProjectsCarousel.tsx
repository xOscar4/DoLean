import { router } from 'expo-router';
import { ArrowRight, AudioLines } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { getProjectColor, type Project } from '@/entities/project';
import { formatRelativeDate } from '@/shared/lib';
import { colors, layout, radii, spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui';

const CARD_WIDTH = 150;

interface RecentProjectsCarouselProps {
  projects: Project[];
}

export function RecentProjectsCarousel({ projects }: RecentProjectsCarouselProps) {
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
    >
      {projects.map((project) => {
        const tone = getProjectColor(project.id);

        return (
          <Pressable
            accessibilityHint="Abre el detalle del proyecto"
            accessibilityLabel={`Proyecto ${project.name}`}
            accessibilityRole="button"
            key={project.id}
            onPress={() =>
              router.push({ pathname: '/projects/[id]', params: { id: project.id } })
            }
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={[styles.icon, { backgroundColor: tone.bg }]}>
              <AudioLines color={tone.fg} size={20} />
            </View>
            <AppText numberOfLines={2} style={styles.name} variant="bodyStrong">
              {project.name}
            </AppText>
            <AppText color={colors.textFaint} numberOfLines={1} variant="caption">
              {formatRelativeDate(project.updatedAt)}
            </AppText>
          </Pressable>
        );
      })}

      <Pressable
        accessibilityLabel="Ver todos los proyectos"
        accessibilityRole="link"
        onPress={() => router.navigate('/projects')}
        style={({ pressed }) => [styles.card, styles.seeAll, pressed && styles.pressed]}
      >
        <View style={styles.seeAllIcon}>
          <ArrowRight color={colors.primary} size={20} />
        </View>
        <AppText color={colors.primary} variant="label">
          Ver todos
        </AppText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // La página tiene padding lateral: el carrusel lo compensa para llegar al borde.
  scroll: {
    marginHorizontal: -layout.screenPadding,
  },
  content: {
    gap: spacing.md,
    paddingHorizontal: layout.screenPadding,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.sm,
    minHeight: 140,
    padding: 14,
    width: CARD_WIDTH,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  icon: {
    alignItems: 'center',
    borderRadius: radii.md,
    height: 40,
    justifyContent: 'center',
    marginBottom: 4,
    width: 40,
  },
  name: {
    flexGrow: 1,
  },
  seeAll: {
    alignItems: 'center',
    borderStyle: 'dashed',
    justifyContent: 'center',
    width: 110,
  },
  seeAllIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
});

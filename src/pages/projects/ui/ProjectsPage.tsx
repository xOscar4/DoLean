import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { CalendarDays, Clock, FolderOpen, Folders, Search, SearchX } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { ProjectCard, useProjectsQuery, type Project } from '@/entities/project';
import { CreateProjectAction } from '@/features/project/create-project';
import { getErrorMessage } from '@/shared/api';
import { formatRelativeDate, pluralize } from '@/shared/lib';
import { colors, gradients, radii, spacing } from '@/shared/theme';
import {
  AppText,
  Button,
  EmptyState,
  ErrorState,
  InlineAlert,
  Input,
  Screen,
  SegmentedControl,
  SkeletonList,
} from '@/shared/ui';
import { PageHeader } from '@/widgets/app-header';

type SortMode = 'recent' | 'name';

const SORT_OPTIONS = [
  { value: 'recent', label: 'Recientes' },
  { value: 'name', label: 'A–Z' },
] as const;

function isThisMonth(value: string): boolean {
  const date = new Date(value);
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
}

interface SummaryStatProps {
  icon: typeof Folders;
  value: string;
  label: string;
}

function SummaryStat({ icon: Icon, value, label }: SummaryStatProps) {
  return (
    <View style={styles.stat}>
      <View style={styles.statIcon}>
        <Icon color={colors.primary} size={16} />
      </View>
      <AppText numberOfLines={1} variant="bodyStrong">
        {value}
      </AppText>
      <AppText color={colors.textMuted} numberOfLines={1} variant="caption">
        {label}
      </AppText>
    </View>
  );
}

function openProject(project: Project) {
  router.push({ pathname: '/projects/[id]', params: { id: project.id } });
}

export function ProjectsPage() {
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  const projectsQuery = useProjectsQuery();
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProjects = useMemo(() => {
    const matching = normalizedSearch
      ? projects.filter((project) => {
          const haystack = `${project.name} ${project.description ?? ''}`.toLowerCase();
          return haystack.includes(normalizedSearch);
        })
      : projects;

    return [...matching].sort((a, b) =>
      sortMode === 'name'
        ? a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })
        : b.updatedAt.localeCompare(a.updatedAt),
    );
  }, [normalizedSearch, projects, sortMode]);

  // Resumen calculado solo con los datos reales de la lista de proyectos.
  const summary = useMemo(() => {
    const lastUpdated = projects.reduce<string | null>(
      (latest, project) => (!latest || project.updatedAt > latest ? project.updatedAt : latest),
      null,
    );
    return {
      thisMonth: projects.filter((project) => isThisMonth(project.createdAt)).length,
      lastUpdated,
    };
  }, [projects]);

  const countLabel = normalizedSearch
    ? `${filteredProjects.length} de ${projects.length}`
    : `${projects.length} ${pluralize(projects.length, 'proyecto', 'proyectos')}`;

  const emptyContent = projectsQuery.isPending ? (
    <SkeletonList count={4} label="Cargando tus proyectos" />
  ) : projectsQuery.isError ? (
    <ErrorState
      message={getErrorMessage(projectsQuery.error)}
      onRetry={() => {
        void projectsQuery.refetch();
      }}
    />
  ) : normalizedSearch ? (
    <EmptyState
      action={
        <Button
          label="Limpiar búsqueda"
          onPress={() => setSearch('')}
          size="sm"
          variant="secondary"
        />
      }
      description="Prueba con otro nombre o revisa la descripción de tus proyectos."
      icon={SearchX}
      title="Sin coincidencias"
    />
  ) : (
    <EmptyState
      action={
        <CreateProjectAction label="Crear proyecto" onCreated={openProject} size="sm" />
      }
      description="Organiza tus ideas de audio en un espacio con nombre y descripción."
      icon={FolderOpen}
      title="Aún no tienes proyectos"
    />
  );

  return (
    <Screen contentContainerStyle={styles.screen} padded>
      <PageHeader
        right={<CreateProjectAction label="Nuevo" onCreated={openProject} size="sm" />}
        subtitle={`${countLabel} en tu estudio`}
        title="Proyectos"
      />

      <Input
        autoCapitalize="none"
        autoCorrect={false}
        leftIcon={<Search color={colors.textMuted} size={18} />}
        onChangeText={setSearch}
        placeholder="Buscar por nombre o descripción"
        returnKeyType="search"
        value={search}
      />

      {projects.length > 0 ? (
        <LinearGradient
          colors={gradients.hero}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={styles.summary}
        >
          <View pointerEvents="none" style={styles.summaryGlow} />
          <SummaryStat
            icon={Folders}
            label={pluralize(projects.length, 'proyecto', 'proyectos')}
            value={String(projects.length)}
          />
          <View style={styles.statDivider} />
          <SummaryStat icon={CalendarDays} label="este mes" value={String(summary.thisMonth)} />
          <View style={styles.statDivider} />
          <SummaryStat
            icon={Clock}
            label="última actividad"
            value={summary.lastUpdated ? formatRelativeDate(summary.lastUpdated) : '—'}
          />
        </LinearGradient>
      ) : null}

      {projects.length > 1 ? (
        <SegmentedControl
          accessibilityLabel="Ordenar proyectos"
          onChange={setSortMode}
          options={SORT_OPTIONS}
          value={sortMode}
        />
      ) : null}

      {projectsQuery.isError && projects.length > 0 ? (
        <InlineAlert message={getErrorMessage(projectsQuery.error)} />
      ) : null}

      <FlatList
        contentContainerStyle={[
          styles.listContent,
          filteredProjects.length === 0 ? styles.listEmpty : null,
        ]}
        data={filteredProjects}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(project) => project.id}
        ListEmptyComponent={emptyContent}
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={() => {
              void projectsQuery.refetch();
            }}
            progressBackgroundColor={colors.surface}
            refreshing={projectsQuery.isRefetching}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item, index }) => (
          <ProjectCard index={index} project={item} />
        )}
        showsVerticalScrollIndicator={false}
        style={styles.list}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.lg,
    paddingTop: 10,
  },
  summary: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    flexDirection: 'row',
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 14,
  },
  summaryGlow: {
    backgroundColor: colors.primaryGlow,
    borderRadius: 120,
    height: 200,
    left: -50,
    position: 'absolute',
    top: -110,
    width: 200,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.xs,
  },
  statIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: 15,
    height: 30,
    justifyContent: 'center',
    marginBottom: 2,
    width: 30,
  },
  statDivider: {
    alignSelf: 'stretch',
    backgroundColor: colors.border,
    width: 1,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 28,
  },
  listEmpty: {
    flexGrow: 1,
  },
  separator: {
    height: 12,
  },
});

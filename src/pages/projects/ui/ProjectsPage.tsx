import { router } from 'expo-router';
import { FolderOpen, Search, SearchX } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { ProjectCard, useProjectsQuery, type Project } from '@/entities/project';
import { CreateProjectAction } from '@/features/project/create-project';
import { getErrorMessage } from '@/shared/api';
import { pluralize } from '@/shared/lib';
import { colors } from '@/shared/theme';
import {
  Button,
  EmptyState,
  ErrorState,
  InlineAlert,
  Input,
  LoadingState,
  Screen,
} from '@/shared/ui';
import { PageHeader } from '@/widgets/app-header';

function openProject(project: Project) {
  router.push({ pathname: '/projects/[id]', params: { id: project.id } });
}

export function ProjectsPage() {
  const [search, setSearch] = useState('');
  const projectsQuery = useProjectsQuery();
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProjects = useMemo(() => {
    if (!normalizedSearch) {
      return projects;
    }

    return projects.filter((project) => {
      const haystack = `${project.name} ${project.description ?? ''}`.toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [normalizedSearch, projects]);

  const countLabel = normalizedSearch
    ? `${filteredProjects.length} de ${projects.length}`
    : `${projects.length} ${pluralize(projects.length, 'proyecto', 'proyectos')}`;

  const emptyContent = projectsQuery.isPending ? (
    <LoadingState message="Cargando tus proyectos..." />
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
    gap: 16,
    paddingTop: 10,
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

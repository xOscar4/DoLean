export const versionKeys = {
  all: ['versions'] as const,
  list: (audioFileId: string) => [...versionKeys.all, 'list', audioFileId] as const,
};

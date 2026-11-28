export const audioKeys = {
  all: ['audio'] as const,
  list: (projectId: string) => [...audioKeys.all, 'list', projectId] as const,
  detail: (audioFileId: string) => [...audioKeys.all, 'detail', audioFileId] as const,
  analysis: (analysisId: string) => [...audioKeys.all, 'analysis', analysisId] as const,
  notes: (analysisId: string) => [...audioKeys.all, 'notes', analysisId] as const,
  job: (jobId: string) => [...audioKeys.all, 'job', jobId] as const,
  versions: (audioFileId: string) => [...audioKeys.all, 'versions', audioFileId] as const,
};

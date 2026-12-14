export const audioKeys = {
  all: ['audio'] as const,
  list: (projectId: string) => [...audioKeys.all, 'list', projectId] as const,
  detail: (audioFileId: string) => [...audioKeys.all, 'detail', audioFileId] as const,
  analysis: (analysisId: string) => [...audioKeys.all, 'analysis', analysisId] as const,
  key: (analysisId: string, scale: string, tonic = '', mode = '') =>
    [...audioKeys.all, 'key', analysisId, scale, tonic, mode] as const,
  notes: (analysisId: string) => [...audioKeys.all, 'notes', analysisId] as const,
  job: (jobId: string) => [...audioKeys.all, 'job', jobId] as const,
};

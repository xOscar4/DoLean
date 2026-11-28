export const endpoints = {
  auth: {
    register: '/auth/register',
    login: '/auth/login',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
  },
<<<<<<< HEAD
  users: { me: '/users/me', password: '/users/me/password' },
=======
  users: {
    me: '/users/me',
    password: '/users/me/password',
  },
>>>>>>> dd79f23cf7be83344473c9880e3cf5ea0c932fa1
  projects: {
    list: '/projects',
    detail: (projectId: string) => `/projects/${projectId}`,
  },
  audioFiles: {
    list: (projectId: string) => `/projects/${projectId}/audio-files`,
    upload: (projectId: string) => `/projects/${projectId}/audio-files`,
    detail: (audioFileId: string) => `/audio-files/${audioFileId}`,
    remove: (audioFileId: string) => `/audio-files/${audioFileId}`,
    download: (audioFileId: string) => `/audio-files/${audioFileId}/download`,
    startAnalysis: (audioFileId: string) => `/audio-files/${audioFileId}/analyses`,
  },
  analyses: {
    detail: (analysisId: string) => `/analyses/${analysisId}`,
    notes: (analysisId: string) => `/analyses/${analysisId}/notes`,
  },
  corrections: { create: (audioFileId: string) => `/audio-files/${audioFileId}/corrections` },
  versions: {
    list: (audioFileId: string) => `/audio-files/${audioFileId}/versions`,
    detail: (versionId: string) => `/versions/${versionId}`,
    download: (versionId: string) => `/versions/${versionId}/download`,
  },
  jobs: {
    detail: (jobId: string) => `/jobs/${jobId}`,
  },
  corrections: {
    create: (audioFileId: string) => `/audio-files/${audioFileId}/corrections`,
    versions: (audioFileId: string) => `/audio-files/${audioFileId}/versions`,
  },
  versions: {
    detail: (versionId: string) => `/versions/${versionId}`,
    download: (versionId: string) => `/versions/${versionId}/download`,
  },
} as const;
